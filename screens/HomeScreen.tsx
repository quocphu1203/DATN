import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  FlatList,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import database from '@react-native-firebase/database';
import { Product } from '../types/product';
import { useTheme, makeThemedStyles } from '../theme';
import { Review } from '../types/review';
import { Category } from '../types/category';
import { getCategories } from '../api/categories';
import { getApprovedProducts } from '../api/products';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import ProductCard from '../components/ProductCard';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface HomeScreenProps {
  navigation: any;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lastCreatedAt, setLastCreatedAt] = useState<number | undefined>();
  const [hasMore, setHasMore] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviewStats, setReviewStats] = useState<
    Record<
      string,
      {
        avg: number;
        total: number;
      }
    >
  >({});

  // Load batch đầu tiên khi component mount
  useEffect(() => {
    const loadInitialProducts = async () => {
      try {
        setLoadingProducts(true);
        const result = await getApprovedProducts({
          limit: 20,
          sortBy: 'newest',
        });
        setProducts(result.products);
        setLastCreatedAt(result.lastCreatedAt);
        setHasMore(result.hasMore);
      } catch (error: any) {
        console.error('Load products error:', error?.message);
      } finally {
        setLoadingProducts(false);
      }
    };

    loadInitialProducts();
  }, []);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const list = await getCategories();
        setCategories(list);
      } catch (error: any) {
        console.log('Load categories error', error?.message);
      }
    };

    fetchCategories();
  }, []);

  useEffect(() => {
    // Lắng nghe tất cả reviews để tính nhanh avg/count cho từng product
    const ref = database().ref('reviews');
    const onValueChange = ref.on('value', snapshot => {
      const data = snapshot.val() || {};
      const stats: Record<string, { avg: number; total: number }> = {};

      Object.entries<any>(data).forEach(([productId, reviews]) => {
        const list: Review[] = Object.values(reviews || {});
        if (!list.length) return;
        const total = list.length;
        const sum = list.reduce((acc, cur: any) => acc + (cur.rating || 0), 0);
        stats[productId] = { avg: sum / total, total };
      });

      setReviewStats(stats);
    });

    return () => {
      ref.off('value', onValueChange);
    };
  }, []);

  // Hàm lấy ảnh của sản phẩm đầu tiên thuộc category
  const getCategoryImage = (
    categoryId: string,
    defaultIcon: { uri: string },
  ) => {
    const categoryProducts = products.filter(
      p => p.approved === true && p.categoryId === categoryId,
    );
    if (categoryProducts.length > 0) {
      const firstProduct = categoryProducts[0];
      if (firstProduct.images && firstProduct.images.length > 0) {
        return { uri: firstProduct.images[0] };
      }
      if (firstProduct.imageUrl) {
        return { uri: firstProduct.imageUrl };
      }
    }
    // Nếu không có sản phẩm, dùng icon mặc định của category
    return defaultIcon;
  };

  // Tạo ListHeaderComponent sẽ được truyền vào HomeProductSection
  const listHeaderContent = (
    <View style={styles.scroll_view}>
      {/* HEADER */}
      <View style={styles.header}>
        <View>
          <Text style={styles.logo}>Anime Merch</Text>
          <Text style={styles.logoSubtitle}>
            Cộng đồng review figure & merch
          </Text>
        </View>

        <View style={styles.headerRight}>
          {/* User / Sign Out */}
          <TouchableOpacity
            style={[styles.headerIconBtn, user && styles.headerAvatarBtn]}
            onPress={() => {
              if (user) {
                navigation.navigate('Profile');
              } else {
                const parent = navigation.getParent();
                if (parent) {
                  parent.navigate('Login');
                } else {
                  navigation.navigate('Login');
                }
              }
            }}
          >
            {user ? (
              <Text style={styles.headerAvatarText}>
                {(user.displayName || user.email || 'U')[0]?.toUpperCase()}
              </Text>
            ) : (
              <FontAwesome6
                name="user"
                size={20}
                color={theme.colors.text}
                iconStyle="solid"
              />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* BANNER */}
      <BannerCarousel products={products} />

      {/* CATEGORY */}
      <View style={[styles.sectionHeaderRow, styles.sectionHeaderRowInline]}>
        <Text style={styles.sectionTitle}>Danh mục</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Categories')}>
          <Text style={styles.linkText}>Xem tất cả</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryList}
      >
        {categories.map(cat => (
          <TouchableOpacity
            key={cat.id}
            style={styles.categoryItem}
            onPress={() =>
              navigation.navigate('CategoryProducts', {
                categoryId: cat.id,
                categoryName: cat.name,
              })
            }
          >
            <Image
              source={getCategoryImage(cat.id, cat.icon)}
              style={styles.categoryIcon}
              resizeMode="cover"
            />
            <Text style={styles.categoryText}>{cat.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <HomeProductSection
        products={products}
        loading={loadingProducts}
        reviewStats={reviewStats}
        onPressProduct={item =>
          navigation.navigate('ProductDetail', { product: item })
        }
        listHeaderContent={listHeaderContent}
        hasMore={hasMore}
        onLoadMore={async () => {
          if (!hasMore || loadingMore || loadingProducts) return;
          try {
            setLoadingMore(true);
            const result = await getApprovedProducts({
              limit: 20,
              lastCreatedAt,
              sortBy: 'newest',
            });
            setProducts(prev => [...prev, ...result.products]);
            setLastCreatedAt(result.lastCreatedAt);
            setHasMore(result.hasMore);
          } catch (error: any) {
            console.error('Load more products error:', error?.message);
          } finally {
            setLoadingMore(false);
          }
        }}
        loadingMore={loadingMore}
      />
    </SafeAreaView>
  );
};

interface BannerCarouselProps {
  products: Product[];
}

const BannerCarousel: React.FC<BannerCarouselProps> = ({ products }) => {
  const styles = useStyles();
  const [index, setIndex] = useState(0);
  const bannerProducts = useMemo(
    () =>
      products
        .filter(p => p.approved && (p.imageUrl || (p.images ?? []).length > 0))
        .slice(0, 5),
    [products],
  );

  React.useEffect(() => {
    if (bannerProducts.length <= 1) return;

    const id = setInterval(() => {
      setIndex(prev => (prev + 1) % bannerProducts.length);
    }, 4000);

    return () => clearInterval(id);
  }, [bannerProducts.length]);

  if (bannerProducts.length === 0) {
    return (
      <Image
        source={{
          uri: 'https://images.pexels.com/photos/102061/pexels-photo-102061.jpeg?auto=compress&cs=tinysrgb&w=800',
        }}
        style={styles.banner}
      />
    );
  }

  const current = bannerProducts[index];
  const uri =
    current.imageUrl ||
    (current.images && current.images.length > 0
      ? current.images[0]
      : undefined);

  if (!uri) {
    return null;
  }

  return (
    <View style={styles.bannerWrapper}>
      <Image source={{ uri }} style={styles.banner} />
      <View style={styles.bannerOverlay}>
        <Text style={styles.bannerTitle} numberOfLines={1}>
          {current.name}
        </Text>
        {current.price ? (
          <Text style={styles.bannerSubtitle} numberOfLines={1}>
            {current.price}
          </Text>
        ) : null}
      </View>
      {bannerProducts.length > 1 && (
        <View style={styles.bannerDots}>
          {bannerProducts.map((p, i) => (
            <View
              key={p.id}
              style={[styles.bannerDot, i === index && styles.bannerDotActive]}
            />
          ))}
        </View>
      )}
    </View>
  );
};

type RatingFilter = 'all' | '4+' | '3-4' | '<3' | 'no';
type SentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';
type SortMode = 'newest' | 'rating' | 'reviews';

interface HomeProductSectionProps {
  products: Product[];
  loading: boolean;
  reviewStats: Record<
    string,
    {
      avg: number;
      total: number;
    }
  >;
  onPressProduct: (product: Product) => void;
  listHeaderContent?: React.ReactElement;
  hasMore: boolean;
  onLoadMore: () => Promise<void>;
  loadingMore: boolean;
}

const HomeProductSection: React.FC<HomeProductSectionProps> = ({
  products,
  loading,
  reviewStats,
  onPressProduct,
  listHeaderContent,
  hasMore: hasMoreFromProps,
  onLoadMore,
  loadingMore: loadingMoreFromProps,
}) => {
  const styles = useStyles();
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sentimentFilter, setSentimentFilter] =
    useState<SentimentFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const mapAvgToSentiment = (avg: number | undefined): SentimentFilter => {
    if (!avg || Number.isNaN(avg)) {
      return 'neutral';
    }
    if (avg >= 4) return 'positive';
    if (avg < 3) return 'negative';
    return 'neutral';
  };

  const filteredProducts = useMemo(() => {
    let list = products.filter(p => p.approved === true);

    list = list.filter(p => {
      const stats = reviewStats[p.id];
      const avg = stats?.avg ?? 0;
      const total = stats?.total ?? 0;

      // Rating filter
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

      // Sentiment filter (xấp xỉ từ avg rating)
      if (sentimentFilter !== 'all') {
        const sentiment = mapAvgToSentiment(total ? avg : undefined);
        if (sentiment !== sentimentFilter) return false;
      }

      return true;
    });

    const sorted = [...list];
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
  }, [products, reviewStats, ratingFilter, sentimentFilter, sortMode]);

  // Hàm load thêm sản phẩm từ database
  const loadMore = useCallback(async () => {
    if (loadingMoreFromProps || !hasMoreFromProps) {
      return;
    }
    await onLoadMore();
  }, [loadingMoreFromProps, hasMoreFromProps, onLoadMore]);

  // Render footer với loading indicator
  const renderFooter = () => {
    if (loadingMoreFromProps) {
      return (
        <View style={styles.loadMoreContainer}>
          <ActivityIndicator size="small" color={styles.loadMoreText.color} />
          <Text style={styles.loadMoreText}>Đang tải thêm...</Text>
        </View>
      );
    }
    if (!hasMoreFromProps && filteredProducts.length > 0) {
      return (
        <View style={styles.loadMoreContainer}>
          <Text style={styles.loadMoreText}>Đã hiển thị tất cả sản phẩm</Text>
        </View>
      );
    }
    return null;
  };

  // Render empty state
  const renderEmpty = () => {
    if (loading) {
      return (
        <View style={styles.loadingPlaceholder}>
          <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
        </View>
      );
    }
    return (
      <View style={styles.loadingPlaceholder}>
        <Text style={styles.loadingText}>
          Chưa có sản phẩm nào. Hãy là người đầu tiên chia sẻ merch của bạn!
        </Text>
      </View>
    );
  };

  const ratingOptions: { key: RatingFilter; label: string }[] = [
    { key: 'all', label: 'Tất cả' },
    { key: '4+', label: '⭐ 4+' },
    { key: '3-4', label: '3-4★' },
    { key: '<3', label: '<3★' },
    { key: 'no', label: 'Chưa có đánh giá' },
  ];

  const sentimentOptions: { key: SentimentFilter; label: string }[] = [
    { key: 'all', label: 'Mọi cảm xúc' },
    { key: 'positive', label: 'Tích cực' },
    { key: 'neutral', label: 'Trung tính' },
    { key: 'negative', label: 'Tiêu cực' },
  ];

  const sortOptions: { key: SortMode; label: string }[] = [
    { key: 'newest', label: 'Mới nhất' },
    { key: 'rating', label: 'Điểm cao' },
    { key: 'reviews', label: 'Nhiều đánh giá' },
  ];

  // Tạo ListHeaderComponent với header content + filters
  const renderListHeader = () => (
    <>
      {listHeaderContent}
      <View style={styles.scroll_view}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Top anime merch</Text>
          <Text style={styles.sectionSubtitle}>
            Dựa trên đánh giá cộng đồng
          </Text>
        </View>

        {/* FILTER ROWS */}
        <View style={styles.filterRow}>
          {ratingOptions.map(option => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.filterChip,
                ratingFilter === option.key && styles.filterChipActive,
              ]}
              onPress={() =>
                setRatingFilter(prev =>
                  prev === option.key ? 'all' : option.key,
                )
              }
            >
              <Text
                style={[
                  styles.filterChipText,
                  ratingFilter === option.key && styles.filterChipTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.filterRow}>
          {sentimentOptions.map(option => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.filterChipSmall,
                sentimentFilter === option.key && styles.filterChipActive,
              ]}
              onPress={() => setSentimentFilter(option.key)}
            >
              <Text
                style={[
                  styles.filterChipText,
                  sentimentFilter === option.key && styles.filterChipTextActive,
                ]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sortRow}>
          {sortOptions.map(option => (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.sortBtn,
                sortMode === option.key && styles.sortBtnActive,
              ]}
              onPress={() => setSortMode(option.key)}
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
      </View>
    </>
  );

  return (
    <FlatList
      data={filteredProducts}
      renderItem={({ item }) => (
        <ProductCard
          product={item}
          onPress={() => onPressProduct(item)}
          reviewStats={reviewStats}
          cardStyle="grid"
        />
      )}
      keyExtractor={item => item.id}
      numColumns={2}
      columnWrapperStyle={styles.productRow}
      contentContainerStyle={styles.productContainer}
      ListHeaderComponent={renderListHeader}
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      showsVerticalScrollIndicator={false}
    />
  );
};

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },

    scroll_view: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },

    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingTop: theme.spacing.md,
    },

    logo: {
      fontSize: 26,
      fontWeight: '800',
      color: theme.colors.primary,
    },
    logoSubtitle: {
      marginTop: 4,
      fontSize: 12,
      color: theme.colors.textMuted,
    },

    headerRight: {
      flexDirection: 'row',
      columnGap: theme.spacing.sm,
    },

    icon: {
      fontSize: 22,
    },

    actionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: theme.spacing.lg,
      marginBottom: theme.spacing.sm,
    },
    actionBtn: {
      flex: 1,
      backgroundColor: theme.colors.primarySoft,
      paddingVertical: 10,
      marginHorizontal: 4,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    actionText: {
      color: theme.colors.primary,
      textAlign: 'center',
      fontWeight: '600',
      fontSize: 14,
    },

    banner: {
      width: '100%',
      height: '100%',
    },
    bannerWrapper: {
      width: '100%',
      height: 170,
      borderRadius: theme.radius.xl,
      marginVertical: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      overflow: 'hidden',
    },
    bannerOverlay: {
      position: 'absolute',
      left: 16,
      bottom: 16,
      right: 16,
      backgroundColor: 'rgba(0,0,0,0.45)',
      borderRadius: 12,
      paddingHorizontal: 10,
      paddingVertical: 6,
    },
    bannerTitle: {
      color: '#fff',
      fontSize: 15,
      fontWeight: '700',
    },
    bannerSubtitle: {
      marginTop: 2,
      color: '#fbbf24',
      fontSize: 13,
      fontWeight: '600',
    },
    bannerDots: {
      position: 'absolute',
      bottom: 10,
      left: 0,
      right: 0,
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
    },
    bannerDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: 'rgba(255,255,255,0.4)',
    },
    bannerDotActive: {
      width: 9,
      backgroundColor: '#fff',
    },

    sectionHeaderRow: {
      marginTop: theme.spacing.md,
      marginBottom: theme.spacing.sm,
    },
    sectionHeaderRowInline: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },

    sectionTitle: {
      fontSize: theme.typography.heading,
      fontWeight: '700',
      color: theme.colors.text,
    },
    sectionSubtitle: {
      marginTop: 2,
      fontSize: 12,
      color: theme.colors.textMuted,
    },
    linkText: {
      fontSize: 12,
      color: theme.colors.accent,
      fontWeight: '600',
    },

    categoryList: {
      flexDirection: 'row',
      marginBottom: theme.spacing.lg,
      paddingRight: theme.spacing.lg,
    },

    categoryItem: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      width: (SCREEN_WIDTH - theme.spacing.lg * 2 - theme.spacing.sm * 3) / 4,
      marginRight: theme.spacing.sm,
    },

    categoryIcon: {
      width: 52,
      height: 52,
      borderRadius: theme.radius.md,
    },

    categoryText: {
      marginTop: 6,
      fontSize: 12,
      color: theme.colors.text,
    },

    productContainer: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xxl,
    },
    productRow: {
      justifyContent: 'space-between',
      marginBottom: theme.spacing.sm,
    },
    loadMoreContainer: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    loadMoreText: {
      color: theme.colors.textMuted,
      fontSize: 12,
    },

    loadingText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    loadingPlaceholder: {
      alignItems: 'center',
      paddingVertical: 20,
    },
    headerIconBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    headerAvatarBtn: {
      backgroundColor: theme.colors.primarySoft,
      borderColor: theme.colors.primary,
    },
    headerAvatarText: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: theme.spacing.sm,
    },
    filterChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    filterChipSmall: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    filterChipActive: {
      backgroundColor: theme.colors.primarySoft,
      borderColor: theme.colors.primary,
    },
    filterChipText: {
      fontSize: 12,
      color: theme.colors.text,
    },
    filterChipTextActive: {
      color: theme.colors.primary,
      fontWeight: '600',
    },
    sortRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: theme.spacing.md,
    },
    sortBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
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
      color: '#fff',
      fontWeight: '600',
    },
  }),
);

export default HomeScreen;
