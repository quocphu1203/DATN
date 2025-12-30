import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { Product } from '../types/product';
import { useTheme, makeThemedStyles } from '../theme';
import { useWishlist } from '../hooks/useWishlist';
import { useReviewStats } from '../hooks/useReviewStats';
import { DEFAULT_IMAGE } from '../utils/utils';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';

const WishListScreen: React.FC<any> = ({ navigation }) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const { products, loading, removeProduct } = useWishlist(user?.uid || null);
  const reviewStats = useReviewStats();

  const handleRemove = (product: Product) => {
    Alert.alert(
      'Xóa khỏi wish-list',
      `Bạn có chắc chắn muốn xóa "${product.name}" khỏi wish-list?`,
      [
        {
          text: 'Hủy',
          style: 'cancel',
        },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeProduct(product.id);
            } catch (error: any) {
              Alert.alert('Lỗi', error.message || 'Không thể xóa sản phẩm');
            }
          },
        },
      ],
    );
  };

  const renderItem = ({ item }: { item: Product }) => (
    <TouchableOpacity
      style={styles.productCard}
      onPress={() => navigation.navigate('ProductDetail', { product: item })}
    >
      <Image
        source={
          item.images && item.images.length > 0
            ? { uri: item.images[0] }
            : item.imageUrl
            ? { uri: item.imageUrl }
            : { uri: DEFAULT_IMAGE }
        }
        style={styles.productImage}
        resizeMode="cover"
      />
      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        {item.price ? (
          <Text style={styles.productPrice}>{item.price}</Text>
        ) : null}
        {item.categoryName ? (
          <Text style={styles.productCategory}>{item.categoryName}</Text>
        ) : null}
        <View style={styles.ratingRow}>
          <Text style={styles.ratingBadge}>
            ★ {reviewStats[item.id] ? reviewStats[item.id].avg.toFixed(1) : '—'}
          </Text>
          <Text style={styles.ratingText}>
            {reviewStats[item.id]?.total ?? 0} đánh giá
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.removeBtn}
        onPress={() => handleRemove(item)}
      >
        <FontAwesome6
          name="trash"
          size={18}
          color={theme.colors.textMuted}
          iconStyle="solid"
        />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Wish-list của tôi</Text>
      </View>

      {loading ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Đang tải...</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <FontAwesome6
            name="heart"
            size={64}
            color={theme.colors.textMuted}
            style={styles.emptyIcon}
          />
          <Text style={styles.emptyText}>Wish-list của bạn đang trống</Text>
          <Text style={styles.emptySubtext}>
            Hãy thêm sản phẩm yêu thích vào wish-list để xem lại sau
          </Text>
        </View>
      ) : (
        <FlatList
          data={products}
          renderItem={renderItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

export default WishListScreen;

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    listContent: {
      padding: theme.spacing.lg,
    },
    productCard: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      marginBottom: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      ...theme.shadow.soft,
    },
    productImage: {
      width: 100,
      height: 100,
      borderRadius: theme.radius.md,
      marginRight: theme.spacing.md,
    },
    productInfo: {
      flex: 1,
      justifyContent: 'space-between',
    },
    productName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 4,
    },
    productPrice: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    productCategory: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginBottom: 4,
    },
    ratingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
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
    removeBtn: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      marginLeft: theme.spacing.sm,
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    emptyIcon: {
      marginBottom: theme.spacing.lg,
      opacity: 0.5,
    },
    emptyText: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      textAlign: 'center',
      marginBottom: theme.spacing.sm,
    },
    emptySubtext: {
      fontSize: 14,
      color: theme.colors.textMuted,
      textAlign: 'center',
      lineHeight: 20,
    },
  }),
);
