import { useEffect, useState } from 'react';
import { Product } from '../types/product';
import {
  listenWishlist,
  addToWishlist,
  removeFromWishlist,
  listenWishlistStatus,
} from '../api/wishlist';

/**
 * Hook để quản lý wish-list của user
 */
export const useWishlist = (userId: string | null) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setProducts([]);
      setLoading(false);
      return;
    }

    const unsubscribe = listenWishlist(
      userId,
      wishlistProducts => {
        setProducts(wishlistProducts);
        setLoading(false);
      },
      error => {
        console.error('Error loading wishlist:', error);
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [userId]);

  const addProduct = async (productId: string) => {
    if (!userId) return;
    try {
      await addToWishlist(userId, productId);
    } catch (error) {
      console.error('Error adding to wishlist:', error);
      throw error;
    }
  };

  const removeProduct = async (productId: string) => {
    if (!userId) return;
    try {
      await removeFromWishlist(userId, productId);
    } catch (error) {
      console.error('Error removing from wishlist:', error);
      throw error;
    }
  };

  return {
    products,
    loading,
    addProduct,
    removeProduct,
  };
};

/**
 * Hook để kiểm tra trạng thái wish-list của một sản phẩm
 */
export const useWishlistStatus = (userId: string | null, productId: string) => {
  const [isInWishlist, setIsInWishlist] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || !productId) {
      setIsInWishlist(false);
      setLoading(false);
      return;
    }

    const unsubscribe = listenWishlistStatus(userId, productId, status => {
      setIsInWishlist(status);
      setLoading(false);
    });

    return unsubscribe;
  }, [userId, productId]);

  return { isInWishlist, loading };
};
