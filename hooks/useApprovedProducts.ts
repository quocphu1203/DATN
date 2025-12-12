import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';
import { Product } from '../types/product';

export const useApprovedProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ref = database()
      .ref('products')
      .orderByChild('approved')
      .equalTo(true);

    const listener = ref.on('value', snapshot => {
      const data = snapshot.val() || {};
      const list: Product[] = Object.entries<any>(data)
        .map(([id, value]) => ({
          id,
          ...value,
        }))
        .filter(p => p.approved === true); // Đảm bảo chỉ lấy sản phẩm có approved = true

      setProducts(list);
      setLoading(false);
    });

    return () => ref.off('value', listener);
  }, []);

  return { products, loading };
};
