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
import { categories } from '../mock/data';
import { Product } from '../types/product';
import { theme } from '../theme';

interface HomeScreenProps {
  navigation: any;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const { user, signOut } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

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
    const ref = database().ref('products');

    const onValueChange = ref.on('value', snapshot => {
      const data = snapshot.val() || {};
      const list: Product[] = Object.keys(data).map(key => ({
        id: key,
        ...data[key],
      }));
      setProducts(list);
      setLoadingProducts(false);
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
            <Text style={styles.logoSubtitle}>Cộng đồng review figure & merch</Text>
          </View>

          <View style={styles.headerRight}>
            <Text style={styles.icon}>🔍</Text>
            <Text style={styles.icon}>⭐</Text>
            {user ? (
              <TouchableOpacity onPress={handleSignOut}>
                <Text style={styles.icon}>👤</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.icon}>👤</Text>
              </TouchableOpacity>
            )}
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
          <Text style={styles.sectionSubtitle}>Dựa trên đánh giá cộng đồng</Text>
        </View>

        {loadingProducts ? (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
            <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
          </View>
        ) : products.length === 0 ? (
          <View style={{ alignItems: 'center', paddingVertical: 20 }}>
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
                      : item.img
                      ? item.img
                      : {
                          uri: 'https://placehold.co/400x400.png?text=No+Image',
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
                  <View style={styles.ratingRow}>
                    <Text style={styles.ratingBadge}>★ 4.8</Text>
                    <Text style={styles.ratingText}>128 đánh giá</Text>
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
});

export default HomeScreen;
