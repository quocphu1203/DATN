export interface Review {
  id: string;
  userName: string;
  rating: number;
  content: string;
  mediaUrl?: string;
  productId: string;
  userId: string;

  sentiment?: string;
  sentimentScore?: number;

  createdAt?: number | string;
}

export interface AddReviewPayload {
  content: string;
  rating: number;
  mediaUrl?: string;
  userName: string;
}
