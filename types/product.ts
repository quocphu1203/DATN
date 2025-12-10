export interface Product {
  id: string;
  name: string;
  description?: string;
  price?: string | null;
  productUrl?: string | null;
  ownerId: string;
  approved?: boolean;
  createdAt?: number | string;
  categoryId?: string | null;
  categoryName?: string | null;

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
  categoryId?: string | null;
  categoryName?: string | null;
  thumbImage?: { uri: string } | null;
  images?: { uri: string }[];
}
