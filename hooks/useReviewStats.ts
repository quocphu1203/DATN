import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';

export const useReviewStats = () => {
  const [stats, setStats] = useState<
    Record<string, { avg: number; total: number }>
  >({});

  useEffect(() => {
    const ref = database().ref('reviews');

    const listener = ref.on('value', snapshot => {
      const data = snapshot.val() || {};
      const result: Record<string, { avg: number; total: number }> = {};

      Object.entries<any>(data).forEach(([productId, reviews]) => {
        const list = Object.values(reviews || {});
        if (!list.length) return;

        const total = list.length;
        const sum = list.reduce(
          (acc: number, cur: any) => acc + (cur.rating || 0),
          0,
        );

        result[productId] = {
          avg: sum / total,
          total,
        };
      });

      setStats(result);
    });

    return () => ref.off('value', listener);
  }, []);

  return stats;
};
