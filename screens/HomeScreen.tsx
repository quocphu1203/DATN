import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import database from '@react-native-firebase/database';
import { Product } from '../types/product';
import { theme } from '../theme';
import { Review } from '../types/review';
import { Category } from '../types/category';
import { getCategories } from '../api/categories';
import { listenApprovedProducts } from '../api/products';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { DEFAULT_IMAGE } from '../utils/utils';

interface HomeScreenProps {
  navigation: any;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const { user, signOut } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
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

  const handleSignOut = async () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
            navigation.navigate('Login');
          } catch (error: any) {
            Alert.alert('Lỗi', error.message);
          }
        },
      },
    ]);
  };

  useEffect(() => {
    const unsubscribe = listenApprovedProducts(approvedProducts => {
      setProducts(approvedProducts);
      setLoadingProducts(false);
    });

    return unsubscribe;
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll_view}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>Anime Merch</Text>
            <Text style={styles.logoSubtitle}>
              Cộng đồng review figure & merch
            </Text>
          </View>

          <View style={styles.headerRight}>
            {/* Search */}
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={() =>
                navigation.navigate('SearchResult', { keyword: '' })
              }
            >
              <FontAwesome6
                iconStyle="solid"
                name="magnifying-glass"
                size={20}
                color={theme.colors.text}
              />
            </TouchableOpacity>

            {/* Star */}
            <TouchableOpacity style={styles.headerIconBtn}>
              <FontAwesome6
                name="star"
                size={20}
                color={theme.colors.primary}
              />
            </TouchableOpacity>

            {/* User */}
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={
                user ? handleSignOut : () => navigation.navigate('Login')
              }
            >
              <FontAwesome6 name={'user'} size={20} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ACTIONS FOR OWNER PRODUCTS */}
        {user && (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('AddProduct')}
            >
              <Text style={styles.actionText}>+ Thêm sản phẩm</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('MyProducts')}
            >
              <Text style={styles.actionText}>Sản phẩm của tôi</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* BANNER */}
        <Image
          source={{
            uri: 'https://images.pexels.com/photos/102061/pexels-photo-102061.jpeg?auto=compress&cs=tinysrgb&w=800',
          }}
          style={styles.banner}
        />

        {/* CATEGORY */}
        <Text style={styles.sectionTitle}>Danh mục</Text>
        <View style={styles.categoryList}>
          {categories.map(cat => (
            <TouchableOpacity key={cat.id} style={styles.categoryItem}>
              <Image source={cat.icon} style={styles.categoryIcon} />
              <Text style={styles.categoryText}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* PRODUCT LIST */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Top anime merch</Text>
          <Text style={styles.sectionSubtitle}>
            Dựa trên đánh giá cộng đồng
          </Text>
        </View>

        {loadingProducts ? (
          <View style={styles.loadingPlaceholder}>
            <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.loadingPlaceholder}>
            <Text style={styles.loadingText}>
              Chưa có sản phẩm nào. Hãy là người đầu tiên chia sẻ merch của bạn!
            </Text>
          </View>
        ) : (
          <View style={styles.productContainer}>
            {products.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.productCard}
                onPress={() =>
                  navigation.navigate('ProductDetail', { product: item })
                }
              >
                <Image
                  source={
                    item.images && item.images.length > 0
                      ? { uri: item.images[0] }
                      : item.imageUrl
                      ? { uri: item.imageUrl }
                      : item.images
                      ? { uri: item.images[0] }
                      : {
                          uri: DEFAULT_IMAGE,
                        }
                  }
                  style={styles.productImg}
                  resizeMode="cover"
                />
                <View style={styles.cardContent}>
                  <Text style={styles.productName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  {item.price ? (
                    <Text style={styles.productPrice}>{item.price}</Text>
                  ) : null}
                  {item.categoryName ? (
                    <Text style={styles.productCategory}>
                      {item.categoryName}
                    </Text>
                  ) : null}
                  <View style={styles.ratingRow}>
                    <Text style={styles.ratingBadge}>
                      ★{' '}
                      {reviewStats[item.id]
                        ? reviewStats[item.id].avg.toFixed(1)
                        : '—'}
                    </Text>
                    <Text style={styles.ratingText}>
                      {reviewStats[item.id]?.total ?? 0} đánh giá
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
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
    height: 170,
    borderRadius: theme.radius.xl,
    marginVertical: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },

  sectionHeaderRow: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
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

  categoryList: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },

  categoryItem: {
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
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
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  productCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: 8,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    ...theme.shadow.soft,
  },

  productImg: {
    width: '100%',
    height: 150,
    borderRadius: theme.radius.md,
  },

  cardContent: {
    marginTop: 8,
  },

  productName: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
  },

  productPrice: {
    color: theme.colors.primary,
    fontWeight: '700',
    marginTop: 4,
    fontSize: 13,
  },
  productCategory: {
    marginTop: 4,
    color: theme.colors.textMuted,
    fontSize: 12,
  },

  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    columnGap: 6,
  },
  ratingBadge: {
    backgroundColor: theme.colors.chip,
    color: theme.colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radius.sm,
    fontSize: 11,
    fontWeight: '600',
  },
  ratingText: {
    fontSize: 11,
    color: theme.colors.textMuted,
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
});

export default HomeScreen;
