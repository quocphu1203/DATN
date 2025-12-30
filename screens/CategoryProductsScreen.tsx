import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApprovedProducts } from '../hooks/useApprovedProducts';
import { useReviewStats } from '../hooks/useReviewStats';
import { useTheme, makeThemedStyles } from '../theme';
import ProductCard from '../components/ProductCard';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';

type RatingFilter = 'all' | '4+' | '3-4' | '<3' | 'no';
type SentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';
type SortMode = 'newest' | 'rating' | 'reviews';

const CategoryProductsScreen: React.FC<any> = ({ route, navigation }) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { categoryId, categoryName } = route.params || {};

  const { products, loading } = useApprovedProducts();
  const reviewStats = useReviewStats();

  const [keyword, setKeyword] = useState('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');

  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sentimentFilter, setSentimentFilter] =
    useState<SentimentFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  // Filter products by category and other filters
  const filteredProducts = useMemo(() => {
    const mapAvgToSentiment = (
      avg: number | undefined,
    ): SentimentFilter | 'neutral' => {
      if (!avg || Number.isNaN(avg)) {
        return 'neutral';
      }
      if (avg >= 4) return 'positive';
      if (avg < 3) return 'negative';
      return 'neutral';
    };
    let result = products.filter(p => p.approved === true);

    // Filter by category
    if (categoryId) {
      result = result.filter(p => p.categoryId === categoryId);
    }

    // Filter by keyword
    if (keyword.trim()) {
      const k = keyword.toLowerCase();
      result = result.filter(p => p.name?.toLowerCase().includes(k));
    }

    // Filter by price range
    if (minPrice.trim()) {
      const min = parseFloat(minPrice);
      if (!isNaN(min)) {
        result = result.filter(p => {
          const price = parseFloat(p.price || '0');
          return price >= min;
        });
      }
    }

    if (maxPrice.trim()) {
      const max = parseFloat(maxPrice);
      if (!isNaN(max)) {
        result = result.filter(p => {
          const price = parseFloat(p.price || '0');
          return price <= max;
        });
      }
    }

    // Filter by rating & sentiment based on reviewStats
    result = result.filter(p => {
      const statsForProduct = reviewStats[p.id];
      const avg = statsForProduct?.avg ?? 0;
      const total = statsForProduct?.total ?? 0;

      // Rating buckets
      switch (ratingFilter) {
        case '4+':
          if (!(avg >= 4)) return false;
          break;
        case '3-4':
          if (!(avg >= 3 && avg < 4)) return false;
          break;
        case '<3':
          if (!(total > 0 && avg < 3)) return false;
          break;
        case 'no':
          if (total !== 0) return false;
          break;
        default:
          break;
      }

      // Sentiment (xấp xỉ theo avg)
      if (sentimentFilter !== 'all') {
        const sentiment = mapAvgToSentiment(total ? avg : undefined);
        if (sentiment !== sentimentFilter) return false;
      }

      return true;
    });

    // Sort
    const sorted = [...result];
    sorted.sort((a, b) => {
      const aStats = reviewStats[a.id];
      const bStats = reviewStats[b.id];
      const aAvg = aStats?.avg ?? 0;
      const bAvg = bStats?.avg ?? 0;
      const aTotal = aStats?.total ?? 0;
      const bTotal = bStats?.total ?? 0;

      if (sortMode === 'rating') {
        if (bAvg !== aAvg) return bAvg - aAvg;
        return bTotal - aTotal;
      }

      if (sortMode === 'reviews') {
        if (bTotal !== aTotal) return bTotal - aTotal;
        return bAvg - aAvg;
      }

      // newest
      const aCreated = (a as any).createdAt || 0;
      const bCreated = (b as any).createdAt || 0;
      return bCreated - aCreated;
    });

    return sorted;
  }, [
    products,
    categoryId,
    keyword,
    minPrice,
    maxPrice,
    ratingFilter,
    sentimentFilter,
    sortMode,
    reviewStats,
  ]);

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <FontAwesome6
            name="arrow-left"
            size={20}
            color={theme.colors.text}
            iconStyle="solid"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {categoryName || 'Danh mục'}
        </Text>
        <View style={styles.backBtn} />
      </View>

      <FlatList
        data={filteredProducts}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <>
            {/* SEARCH INPUT */}
            <TextInput
              value={keyword}
              onChangeText={setKeyword}
              placeholder="Tìm kiếm sản phẩm..."
              style={styles.searchInput}
              placeholderTextColor={theme.colors.textMuted}
            />

            {/* PRICE FILTERS */}
            <View style={styles.priceFilterRow}>
              <View style={styles.priceInputContainer}>
                <Text style={styles.priceLabel}>Giá từ</Text>
                <TextInput
                  value={minPrice}
                  onChangeText={setMinPrice}
                  placeholder="0"
                  keyboardType="numeric"
                  style={styles.priceInput}
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
              <View style={styles.priceInputContainer}>
                <Text style={styles.priceLabel}>Đến</Text>
                <TextInput
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                  placeholder="∞"
                  keyboardType="numeric"
                  style={styles.priceInput}
                  placeholderTextColor={theme.colors.textMuted}
                />
              </View>
            </View>

            {/* RATING FILTERS */}
            <View style={styles.filterRow}>
              {[
                { key: 'all', label: 'Tất cả' },
                { key: '4+', label: '⭐ 4+' },
                { key: '3-4', label: '3-4★' },
                { key: '<3', label: '<3★' },
                { key: 'no', label: 'Chưa có đánh giá' },
              ].map(option => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterBtn,
                    ratingFilter === option.key && styles.filterBtnActive,
                  ]}
                  onPress={() =>
                    setRatingFilter(prev =>
                      prev === (option.key as RatingFilter)
                        ? 'all'
                        : (option.key as RatingFilter),
                    )
                  }
                >
                  <Text
                    style={[
                      styles.filterBtnText,
                      ratingFilter === option.key && styles.filterBtnTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* SENTIMENT FILTERS */}
            <View style={styles.filterRow}>
              {[
                { key: 'all', label: 'Mọi cảm xúc' },
                { key: 'positive', label: 'Tích cực' },
                { key: 'neutral', label: 'Trung tính' },
                { key: 'negative', label: 'Tiêu cực' },
              ].map(option => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.filterBtnSmall,
                    sentimentFilter === option.key && styles.filterBtnActive,
                  ]}
                  onPress={() =>
                    setSentimentFilter(option.key as SentimentFilter)
                  }
                >
                  <Text
                    style={[
                      styles.filterBtnText,
                      sentimentFilter === option.key &&
                        styles.filterBtnTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* SORT MODES */}
            <View style={styles.sortRow}>
              {[
                { key: 'newest', label: 'Mới nhất' },
                { key: 'rating', label: 'Điểm cao' },
                { key: 'reviews', label: 'Nhiều đánh giá' },
              ].map(option => (
                <TouchableOpacity
                  key={option.key}
                  style={[
                    styles.sortBtn,
                    sortMode === option.key && styles.sortBtnActive,
                  ]}
                  onPress={() => setSortMode(option.key as SortMode)}
                >
                  <Text
                    style={[
                      styles.sortBtnText,
                      sortMode === option.key && styles.sortBtnTextActive,
                    ]}
                  >
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        }
        ListEmptyComponent={
          loading ? (
            <Text style={styles.textMuted}>Đang tải...</Text>
          ) : (
            <Text style={styles.textMuted}>
              Không tìm thấy sản phẩm nào trong danh mục này
            </Text>
          )
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onPress={() =>
              navigation.navigate('ProductDetail', { product: item })
            }
            reviewStats={reviewStats}
            cardStyle="grid"
          />
        )}
        contentContainerStyle={styles.content}
      />
    </SafeAreaView>
  );
};

export default CategoryProductsScreen;

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    backBtn: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerTitle: {
      flex: 1,
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
      textAlign: 'center',
    },
    content: {
      padding: theme.spacing.lg,
    },
    searchInput: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: 12,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      marginBottom: theme.spacing.md,
      color: theme.colors.text,
    },
    priceFilterRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.md,
    },
    priceInputContainer: {
      flex: 1,
    },
    priceLabel: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginBottom: 4,
    },
    priceInput: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      padding: 10,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      color: theme.colors.text,
    },
    filterRow: {
      flexDirection: 'row',
      marginBottom: theme.spacing.md,
      gap: 8,
    },
    filterBtn: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    filterBtnActive: {
      backgroundColor: theme.colors.primarySoft,
      borderColor: theme.colors.primary,
    },
    filterBtnText: {
      color: theme.colors.text,
      fontSize: 12,
    },
    filterBtnTextActive: {
      color: theme.colors.primary,
      fontWeight: '600',
    },
    filterBtnSmall: {
      paddingVertical: 4,
      paddingHorizontal: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    sortRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: theme.spacing.md,
    },
    sortBtn: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    sortBtnActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    sortBtnText: {
      fontSize: 12,
      color: theme.colors.text,
    },
    sortBtnTextActive: {
      color: theme.colors.surface,
      fontWeight: '600',
    },
    row: {
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
    },
    textMuted: {
      textAlign: 'center',
      color: theme.colors.textMuted,
      marginTop: 20,
    },
  }),
);
