import {
  ref,
  getDatabase,
  push,
  set,
  onValue,
} from '@react-native-firebase/database';
import { Review } from '../types/review';
import analyzeSentiment from './sentiment';

export async function addReview(
  productId: string,
  review: Omit<Review, 'id' | 'createdAt' | 'sentiment' | 'sentimentScore'>,
) {
  let sentimentData: {
    sentiment?: Review['sentiment'];
    sentimentScore?: number;
  } = {};

  try {
    sentimentData = await analyzeSentiment(review.content);
  } catch (e) {
    //  fallback nếu server local tắt
    sentimentData = {
      sentiment: 'neutral',
      sentimentScore: 0,
    };
  }

  //  reviews/{productId}/{reviewId}
  const reviewsRef = ref(getDatabase(), `reviews/${productId}`);
  const newReviewRef = push(reviewsRef);

  const reviewData: Omit<Review, 'id'> = {
    ...review,
    productId,
    ...sentimentData,
    createdAt: Date.now(),
  };

  await set(newReviewRef, reviewData);

  return {
    id: newReviewRef.key as string,
    ...reviewData,
  };
}

export function listenReviewsByProduct(
  productId: string,
  callback: (reviews: Review[]) => void,
) {
  const reviewsRef = ref(getDatabase(), `reviews/${productId}`);

  return onValue(reviewsRef, snapshot => {
    const data = snapshot.val() || {};

    const list: Review[] = Object.entries(data).map(([id, value]: any) => ({
      id,
      productId,
      ...value,
    }));

    // ✅ sort mới nhất lên đầu
    list.sort((a: any, b: any) => (b.createdAt || 0) - (a.createdAt || 0));

    callback(list);
  });
}
