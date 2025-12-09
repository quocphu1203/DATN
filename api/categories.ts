import database from '@react-native-firebase/database';
import { Category } from '../types/category';

const categoriesRef = database().ref('categories');

const normalizeSnapshot = (snapshot: any): Category[] => {
  const data = snapshot.val() || {};
  return Object.keys(data).map(key => ({
    id: key,
    ...data[key],
  }));
};

export const getCategories = async (): Promise<Category[]> => {
  const snapshot = await categoriesRef.once('value');
  return normalizeSnapshot(snapshot);
};
