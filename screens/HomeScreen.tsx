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
import ProductCard from '../components/ProductCard';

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
      // Đảm bảo chỉ hiển thị sản phẩm có approved = true
      const filtered = approvedProducts.filter(p => p.approved === true);
      setProducts(filtered);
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
            {/* User / Sign Out */}
            <TouchableOpacity
              style={styles.headerIconBtn}
              onPress={
                user ? handleSignOut : () => navigation.navigate('Login')
              }
            >
              <FontAwesome6
                name="user"
                size={20}
                color={theme.colors.text}
                iconStyle="solid"
              />
            </TouchableOpacity>
          </View>
        </View>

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
              <ProductCard
                key={item.id}
                product={item}
                onPress={() =>
                  navigation.navigate('ProductDetail', { product: item })
                }
                reviewStats={reviewStats}
                cardStyle="grid"
              />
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
