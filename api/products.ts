import database from '@react-native-firebase/database';
import { AddProductParams, Product } from '../types/product';
import storage from '@react-native-firebase/storage';

export const subscribeUserProducts = (
  userId: string,
  onChange: (products: Product[]) => void,
  onError?: (error: any) => void,
) => {
  // get all products of user from firebase products table with ownerId = user.uid
  const productsRef = database()
    .ref(`products`)
    .orderByChild('ownerId')
    .equalTo(userId);
  productsRef.on(
    'value',
    snapshot => {
      const products = snapshot.val() || {};
      const list: Product[] = Object.keys(products).map(key => ({
        id: key,
        ...products[key],
      }));
      list.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));

      onChange(list);
    },
    error => {
      if (onError) {
        onError(error);
      }
    },
  );
  return () => productsRef.off('value');
};

export const addProduct = async ({
  userId,
  name,
  description,
  productUrl = null,
  price = null,
  categoryId = null,
  categoryName = null,
  thumbImage,
  images = [],
}: AddProductParams): Promise<Product> => {
  // 1️⃣ Tạo productId
  const productRef = database().ref('products').push();
  const productId = productRef.key as string;

  // 2️⃣ Upload thumbnail
  let thumbUrl: string | null = null;
  if (thumbImage?.uri) {
    const fileName = `${userId}_${productId}_thumb.jpg`;
    const ref = storage().ref(`productThumbnails/${productId}/${fileName}`);
    await ref.putFile(thumbImage.uri);
    thumbUrl = await ref.getDownloadURL();
  }

  // 3️⃣ Upload images
  const uploadedUrls: string[] = [];
  for (let i = 0; i < images.length; i++) {
    const fileName = `${userId}_${productId}_${i}.jpg`;
    const ref = storage().ref(`productImages/${productId}/${fileName}`);
    await ref.putFile(images[i].uri);
    const url = await ref.getDownloadURL();
    uploadedUrls.push(url);
  }

  const firstImageUrl = thumbUrl || uploadedUrls[0] || null;

  // 4️⃣ Tạo object product
  const productData: Product = {
    id: productId,
    name,
    description,
    productUrl,
    price,
    categoryId,
    categoryName,
    approved: false,
    imageUrl: firstImageUrl,
    images: uploadedUrls,
    ownerId: userId,
    createdAt: Date.now(),
  };

  // 5️⃣ Lưu DB
  await productRef.set(productData);

  return productData;
};

export const deleteProduct = (productId: string) =>
  database().ref(`products/${productId}`).remove();

export const updateProduct = async (
  productId: string,
  payload: Partial<
    Pick<
      Product,
      | 'name'
      | 'description'
      | 'price'
      | 'productUrl'
      | 'categoryId'
      | 'categoryName'
    >
  >,
) => {
  const ref = database().ref(`products/${productId}`);
  await ref.update({
    ...payload,
    // Sau khi sửa, có thể cần duyệt lại
    approved: false,
  });
};

// Upload ảnh sản phẩm ngay khi chọn, trả về url + path để có thể xoá
export const uploadProductImageNow = async ({
  uri,
  userId,
  kind,
}: {
  uri: string;
  userId: string;
  kind: 'thumb' | 'image';
}): Promise<{ url: string; path: string }> => {
  const timestamp = Date.now();
  const fileName = `${kind}_${userId}_${timestamp}.jpg`;
  const path = `productUploads/${userId}/${fileName}`;

  const ref = storage().ref(path);
  await ref.putFile(uri);
  const url = await ref.getDownloadURL();

  return { url, path };
};

export const deleteProductImageNow = async (path: string) => {
  try {
    const ref = storage().ref(path);
    await ref.delete();
  } catch (e) {
    // bỏ qua lỗi (ví dụ file đã bị xoá)
    console.log('deleteProductImageNow error', e);
  }
};

// Tạo sản phẩm dùng sẵn url ảnh đã upload
export const createProductWithUrls = async ({
  userId,
  name,
  description,
  productUrl = null,
  price = null,
  categoryId = null,
  categoryName = null,
  thumbUrl,
  imageUrls = [],
}: {
  userId: string;
  name: string;
  description: string;
  productUrl?: string | null;
  price?: string | null;
  categoryId?: string | null;
  categoryName?: string | null;
  thumbUrl: string | null;
  imageUrls: string[];
}): Promise<Product> => {
  const productRef = database().ref('products').push();
  const productId = productRef.key as string;

  const firstImageUrl = thumbUrl || imageUrls[0] || null;

  const productData: Product = {
    id: productId,
    name,
    description,
    productUrl,
    price,
    categoryId,
    categoryName,
    approved: false,
    imageUrl: firstImageUrl,
    images: imageUrls,
    ownerId: userId,
    createdAt: Date.now(),
  };

  await productRef.set(productData);

  return productData;
};

export const listenApprovedProducts = (
  onData: (products: Product[]) => void,
  onError?: (error: any) => void,
) => {
  const ref = database().ref('products').orderByChild('approved').equalTo(true);

  const listener = ref.on(
    'value',
    snapshot => {
      const data = snapshot.val() || {};

      const list: Product[] = Object.entries(data)
        .map(([id, value]: any) => ({
          id,
          ...value,
        }))
        .filter((p: Product) => p.approved === true); // Đảm bảo chỉ lấy sản phẩm có approved = true
      onData(list);
    },
    error => {
      console.error('listenApprovedProducts error:', error);
      onError?.(error);
    },
  );

  // ✅ trả về hàm unsubscribe
  return () => ref.off('value', listener);
};

// Lấy sản phẩm đã approved theo batch với pagination
export interface GetApprovedProductsParams {
  limit?: number; // Số lượng sản phẩm mỗi lần lấy (mặc định 20)
  lastCreatedAt?: number; // createdAt của sản phẩm cuối cùng đã lấy (để pagination)
  sortBy?: 'newest' | 'rating' | 'reviews'; // Cách sắp xếp (chỉ newest được hỗ trợ ở DB level)
}

export interface GetApprovedProductsResult {
  products: Product[];
  hasMore: boolean; // Còn sản phẩm để load không
  lastCreatedAt?: number; // createdAt của sản phẩm cuối cùng (để load tiếp)
}

export const getApprovedProducts = async (
  params: GetApprovedProductsParams = {},
): Promise<GetApprovedProductsResult> => {
  const { limit = 20, lastCreatedAt, sortBy = 'newest' } = params;

  try {
    const baseQuery = database()
      .ref('products')
      .orderByChild('approved')
      .equalTo(true);
    const fetchLimit = limit * 2; // Buffer để xử lý pagination

    let snapshot;
    // Lấy từ database với limit (không lấy full nữa!)
    snapshot = await baseQuery.limitToLast(fetchLimit).once('value');

    const data = snapshot.val() || {};

    // Convert sang array
    let list: Product[] = Object.entries(data)
      .map(([id, value]: any) => ({
        id,
        ...value,
      }))
      .filter((p: Product) => p.approved === true); // Double check

    // Sort theo createdAt (mới nhất trước) ở client side
    if (sortBy === 'newest') {
      list.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));
    }

    // Nếu có lastCreatedAt, filter để lấy các sản phẩm cũ hơn (pagination)
    if (lastCreatedAt !== undefined) {
      list = list.filter((p: any) => (p.createdAt || 0) < lastCreatedAt);
    }

    // Lấy đúng số lượng cần thiết
    const products = list.slice(0, limit);

    // Kiểm tra xem còn sản phẩm để load không
    const rawDataCount = Object.keys(data).length;
    // hasMore = true nếu:
    // 1. Số lượng sau khi filter >= limit (còn thêm trong batch hiện tại)
    // 2. Hoặc số lượng raw data = fetchLimit (có thể còn thêm trong DB)
    const hasMore = list.length >= limit || rawDataCount >= fetchLimit;

    // Lấy createdAt của sản phẩm cuối cùng để dùng làm cursor cho lần query tiếp theo
    const lastItem = products[products.length - 1];
    const nextLastCreatedAt = lastItem
      ? (lastItem as any).createdAt
      : undefined;

    return {
      products,
      hasMore,
      lastCreatedAt: nextLastCreatedAt,
    };
  } catch (error) {
    console.error('getApprovedProducts error:', error);
    throw error;
  }
};
