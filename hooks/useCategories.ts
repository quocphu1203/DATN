import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';

export interface Category {
  id: string;
  name: string;
}

export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const ref = database().ref('categories');

    const listener = ref.on('value', snapshot => {
      const data = snapshot.val() || {};

      const list: Category[] = Object.entries<any>(data).map(([id, value]) => ({
        id,
        name: value.name,
      }));

      setCategories(list);
      setLoading(false);
    });

    return () => ref.off('value', listener);
  }, []);

  return { categories, loading };
};
