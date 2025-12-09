export interface Product {
  id: string;
  name: string;
  description?: string;
  price?: string | null;
  productUrl?: string | null;
  ownerId: string;
  createdAt?: number | string;

  // Ảnh chính (giữ để tương thích dữ liệu cũ)
  imageUrl?: string | null;
  // Danh sách nhiều ảnh
  images?: string[];
}

export interface AddProductParams {
  userId: string;
  name: string;
  description: string;
  productUrl?: string | null;
  price?: string | null;
  thumbImage?: { uri: string } | null;
  images?: { uri: string }[];
}
