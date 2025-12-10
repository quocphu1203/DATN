import { useMemo } from 'react';
import { useCategories } from './useCategories';

export const useCategoryMap = () => {
  const { categories, loading } = useCategories();

  const map = useMemo(() => {
    const result: Record<string, string> = {};
    categories.forEach(cat => {
      result[cat.id] = cat.name;
    });
    return result;
  }, [categories]);

  return { categoryMap: map, loading };
};
