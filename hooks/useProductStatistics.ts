import { useEffect, useState } from 'react';
import database from '@react-native-firebase/database';
import { Product } from '../types/product';
import { Review } from '../types/review';

export interface ProductStatistics {
  productId: string;
  productName: string;
  totalReviews: number;
  averageRating: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  reviews: Review[];
}

export interface OverallStatistics {
  totalProducts: number;
  totalReviews: number;
  averageRating: number;
  productsWithReviews: number;
  productsWithoutReviews: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  sentimentDistribution: {
    positive: number;
    neutral: number;
    negative: number;
  };
  productStats: ProductStatistics[];
}

export const useProductStatistics = (userId: string | null) => {
  const [statistics, setStatistics] = useState<OverallStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setLoading(false);
      return;
    }

    const productsRef = database().ref('products');
    const reviewsRef = database().ref('reviews');

    const fetchStatistics = async () => {
      try {
        // Lấy tất cả sản phẩm của user
        const productsSnapshot = await productsRef
          .orderByChild('ownerId')
          .equalTo(userId)
          .once('value');
        const productsData = productsSnapshot.val() || {};
        const userProducts: Product[] = Object.entries(productsData).map(
          ([id, value]: [string, any]) => ({
            id,
            ...value,
          }),
        );

        // Lấy tất cả reviews
        const reviewsSnapshot = await reviewsRef.once('value');
        const reviewsData = reviewsSnapshot.val() || {};

        // Tính toán thống kê
        const productStats: ProductStatistics[] = [];
        let totalReviews = 0;
        let totalRating = 0;
        const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        const sentimentDistribution = {
          positive: 0,
          neutral: 0,
          negative: 0,
        };

        userProducts.forEach(product => {
          const productReviews: Review[] = Object.entries(
            reviewsData[product.id] || {},
          ).map(([id, value]: [string, any]) => ({
            id,
            productId: product.id,
            ...value,
          }));

          if (productReviews.length === 0) {
            return;
          }

          const ratingDist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
          const sentimentDist = {
            positive: 0,
            neutral: 0,
            negative: 0,
          };

          let productTotalRating = 0;

          productReviews.forEach(review => {
            const rating = Math.round(review.rating || 0);
            if (rating >= 1 && rating <= 5) {
              ratingDist[rating as keyof typeof ratingDist]++;
              ratingDistribution[rating as keyof typeof ratingDistribution]++;
            }
            productTotalRating += review.rating || 0;

            // Phân loại sentiment
            const sentiment = review.sentiment || 'neutral';
            if (sentiment === 'positive') {
              sentimentDist.positive++;
              sentimentDistribution.positive++;
            } else if (sentiment === 'negative') {
              sentimentDist.negative++;
              sentimentDistribution.negative++;
            } else {
              sentimentDist.neutral++;
              sentimentDistribution.neutral++;
            }
          });

          totalReviews += productReviews.length;
          totalRating += productTotalRating;

          productStats.push({
            productId: product.id,
            productName: product.name,
            totalReviews: productReviews.length,
            averageRating: productTotalRating / productReviews.length || 0,
            ratingDistribution: ratingDist,
            sentimentDistribution: sentimentDist,
            reviews: productReviews,
          });
        });

        const productsWithReviews = productStats.length;
        const productsWithoutReviews =
          userProducts.length - productsWithReviews;

        setStatistics({
          totalProducts: userProducts.length,
          totalReviews,
          averageRating: totalReviews > 0 ? totalRating / totalReviews : 0,
          productsWithReviews,
          productsWithoutReviews,
          ratingDistribution,
          sentimentDistribution,
          productStats: productStats.sort(
            (a, b) => b.totalReviews - a.totalReviews,
          ),
        });
      } catch (error) {
        console.error('Error fetching statistics:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStatistics();

    // Listen for changes
    const productsListener = productsRef
      .orderByChild('ownerId')
      .equalTo(userId)
      .on('value', () => {
        fetchStatistics();
      });

    const reviewsListener = reviewsRef.on('value', () => {
      fetchStatistics();
    });

    return () => {
      productsRef.off('value', productsListener);
      reviewsRef.off('value', reviewsListener);
    };
  }, [userId]);

  return { statistics, loading };
};
