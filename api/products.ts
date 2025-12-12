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
