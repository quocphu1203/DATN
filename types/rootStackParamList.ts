import { Product } from './product';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Home: undefined;
  ProductDetail: { product: Product };
  AddProduct: undefined;
  MyProducts: undefined;
  ProductReviews: { product: Product };
  SearchResult: { query: string };
};
