import { Product } from './product';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  MainTabs: undefined;
  PublicTabs: undefined;
  ProductDetail: { product: Product };
  ProductReviews: { product: Product };
  CategoryProducts: { categoryId: string; categoryName: string };
  SearchResult: { keyword?: string };
  Statistics: undefined;
  Profile: undefined;
  EditProduct: { product: Product };
  Categories: undefined;
};
