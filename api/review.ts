import {
  ref,
  getDatabase,
  push,
  set,
  onValue,
  update,
  remove,
} from '@react-native-firebase/database';
import { Review } from '../types/review';
import analyzeSentiment from './sentiment';

const convertSentimentScoreToStars = (score?: number) => {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return undefined;
  }

  // Sentiment server trả về 0-1, map lên thang sao 0-5 (làm tròn 0.1)
  const clamped = Math.max(0, Math.min(1, score));
  return parseFloat((clamped * 5).toFixed(1));
};

export async function addReview(
  productId: string,
  review: Omit<Review, 'id' | 'createdAt' | 'sentiment' | 'sentimentScore'> &
    Partial<Pick<Review, 'sentiment' | 'sentimentScore'>>,
) {
  let sentimentData: {
    sentiment?: Review['sentiment'];
    sentimentScore?: number;
  } = {
    sentiment: review.sentiment,
    sentimentScore: review.sentimentScore,
  };

  // Nếu caller không truyền sẵn sentiment (ví dụ trường hợp có text transcribe riêng),
  // fallback sang phân tích trên content.
  if (sentimentData.sentimentScore === undefined && review.content) {
    try {
      sentimentData = await analyzeSentiment(review.content);
    } catch {
      //  fallback nếu server local tắt
      sentimentData = {
        sentiment: 'neutral',
        sentimentScore: 0,
      };
    }
  }

  //  reviews/{productId}/{reviewId}
  const reviewsRef = ref(getDatabase(), `reviews/${productId}`);
  const newReviewRef = push(reviewsRef);

  const reviewData: Omit<Review, 'id'> = {
    ...review,
    rating:
      convertSentimentScoreToStars(sentimentData.sentimentScore) ??
      review.rating,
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

export async function updateReview(
  productId: string,
  reviewId: string,
  payload: Partial<Pick<Review, 'content' | 'mediaUrl' | 'rating'>>,
) {
  const reviewRef = ref(getDatabase(), `reviews/${productId}/${reviewId}`);

  let sentimentData: {
    sentiment?: Review['sentiment'];
    sentimentScore?: number;
  } = {};

  if (payload.content) {
    try {
      sentimentData = await analyzeSentiment(payload.content);
    } catch {
      sentimentData = {
        sentiment: 'neutral',
        sentimentScore: 0,
      };
    }
  }

  const ratingFromSentiment = convertSentimentScoreToStars(
    sentimentData.sentimentScore,
  );

  await update(reviewRef, {
    ...payload,
    ...(ratingFromSentiment ? { rating: ratingFromSentiment } : {}),
    ...sentimentData,
    updatedAt: Date.now(),
  });
}

export async function deleteReview(productId: string, reviewId: string) {
  const reviewRef = ref(getDatabase(), `reviews/${productId}/${reviewId}`);
  await remove(reviewRef);
}
