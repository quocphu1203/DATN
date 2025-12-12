import database from '@react-native-firebase/database';
import { Product } from '../types/product';

/**
 * Thêm sản phẩm vào wish-list của user
 */
export const addToWishlist = async (
  userId: string,
  productId: string,
): Promise<void> => {
  const wishlistRef = database().ref(`wishlists/${userId}/${productId}`);
  await wishlistRef.set({
    productId,
    addedAt: Date.now(),
  });
};

/**
 * Xóa sản phẩm khỏi wish-list của user
 */
export const removeFromWishlist = async (
  userId: string,
  productId: string,
): Promise<void> => {
  const wishlistRef = database().ref(`wishlists/${userId}/${productId}`);
  await wishlistRef.remove();
};

/**
 * Kiểm tra xem sản phẩm có trong wish-list không
 */
export const isInWishlist = async (
  userId: string,
  productId: string,
): Promise<boolean> => {
  const wishlistRef = database().ref(`wishlists/${userId}/${productId}`);
  const snapshot = await wishlistRef.once('value');
  return snapshot.exists();
};

/**
 * Lắng nghe danh sách wish-list của user và lấy thông tin sản phẩm
 */
export const listenWishlist = (
  userId: string,
  onData: (products: Product[]) => void,
  onError?: (error: any) => void,
) => {
  const wishlistRef = database().ref(`wishlists/${userId}`);
  const productsRef = database().ref('products');

  const listener = wishlistRef.on(
    'value',
    async snapshot => {
      const wishlistData = snapshot.val() || {};
      const productIds = Object.keys(wishlistData);

      if (productIds.length === 0) {
        onData([]);
        return;
      }

      // Lấy thông tin sản phẩm từ productIds
      const productPromises = productIds.map(async productId => {
        const productSnapshot = await productsRef
          .child(productId)
          .once('value');
        const productData = productSnapshot.val();
        if (productData) {
          return {
            id: productId,
            ...productData,
          } as Product;
        }
        return null;
      });

      const products = (await Promise.all(productPromises)).filter(
        p => p !== null,
      ) as Product[];

      // Chỉ lấy sản phẩm đã được approved
      const approvedProducts = products.filter(p => p.approved === true);
      onData(approvedProducts);
    },
    error => {
      console.error('listenWishlist error:', error);
      onError?.(error);
    },
  );

  return () => wishlistRef.off('value', listener);
};

/**
 * Lắng nghe trạng thái wish-list của một sản phẩm cụ thể
 */
export const listenWishlistStatus = (
  userId: string,
  productId: string,
  onStatusChange: (isInWishlist: boolean) => void,
) => {
  const wishlistRef = database().ref(`wishlists/${userId}/${productId}`);

  const listener = wishlistRef.on('value', snapshot => {
    onStatusChange(snapshot.exists());
  });

  return () => wishlistRef.off('value', listener);
};
