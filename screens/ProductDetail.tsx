import React, { useEffect, useState, useLayoutEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { Product } from '../types/product';
import { useTheme, makeThemedStyles } from '../theme';
import { listenReviewsByProduct } from '../api/review';
import { Review } from '../types/review';
import { DEFAULT_IMAGE } from '../utils/utils';
import { useCategoryMap } from '../hooks/useCategoryMap';
import { useAuth } from '../contexts/AuthContext';
import { useWishlistStatus, useWishlist } from '../hooks/useWishlist';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import ReviewCard from '../components/ReviewCard';

interface ProductDetailProps {
  route: { params: { product: Product } };
  navigation: any;
}

const ProductDetail: React.FC<ProductDetailProps> = ({ route, navigation }) => {
  const { product } = route.params;
  const { theme } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();

  // Hide bottom tab bar when this screen is focused
  useLayoutEffect(() => {
    const parent = navigation.getParent();
    if (parent) {
      parent.setOptions({
        tabBarStyle: { display: 'none' },
      });
    }
    return () => {
      if (parent) {
        parent.setOptions({
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopWidth: 1,
            borderTopColor: theme.colors.borderSoft,
            paddingTop: 8,
            paddingBottom: 8,
            height: 60,
          },
        });
      }
    };
  }, [navigation, theme.colors.surface, theme.colors.borderSoft]);

  const { isInWishlist, loading: wishlistLoading } = useWishlistStatus(
    user?.uid || null,
    product.id,
  );
  const { addProduct, removeProduct } = useWishlist(user?.uid || null);

  const [reviews, setReviews] = useState<Review[]>([]);
  const stats = React.useMemo(() => {
    if (!reviews.length) {
      return { avg: 0, total: 0 };
    }
    const total = reviews.length;
    const sum = reviews.reduce((acc, cur) => acc + (cur.rating || 0), 0);
    return { avg: sum / total, total };
  }, [reviews]);

  const { categoryMap } = useCategoryMap();

  const thumb = product.imageUrl;
  const images = product.images || [];

  useEffect(() => {
    const unsubscribe = listenReviewsByProduct(product.id, setReviews);

    return () => unsubscribe();
  }, [product.id]);

  const handleToggleWishlist = async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Vui lòng đăng nhập để sử dụng wish-list');
      return;
    }

    try {
      if (isInWishlist) {
        await removeProduct(product.id);
      } else {
        await addProduct(product.id);
      }
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể cập nhật wish-list');
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* HEADER / BACK */}
      <View style={styles.headerRow}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Chi tiết merch
        </Text>
        <Text style={styles.backIcon}> </Text>
      </View>

      {/* THUMB IMAGE */}
      <View style={styles.heroWrapper}>
        <Image
          source={
            thumb
              ? { uri: thumb }
              : {
                  uri: DEFAULT_IMAGE,
                }
          }
          style={styles.productImg}
          resizeMode="cover"
        />
        <View style={styles.heroOverlayBottom}>
          <View style={styles.ratingChip}>
            <Text style={styles.ratingChipText}>
              ★ {stats.total ? stats.avg.toFixed(1) : '—'}
            </Text>
          </View>
          <View style={styles.categoryChip}>
            <Text style={styles.categoryChipText}>
              {product.categoryId
                ? categoryMap[product.categoryId] ?? 'Không rõ'
                : 'Không rõ'}
            </Text>
          </View>
        </View>
      </View>

      {/* LIST PRODUCT IMAGES */}
      {images.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.imageCarousel}
        >
          {images.map((uri, index) => (
            <Image
              key={index}
              source={{ uri }}
              style={styles.smallImage}
              resizeMode="cover"
            />
          ))}
        </ScrollView>
      )}

      {/* PRODUCT INFO */}
      <View style={styles.infoBox}>
        <Text style={styles.productName}>{product.name}</Text>
        {product.price ? (
          <Text style={styles.productPrice}>{product.price}</Text>
        ) : null}

        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillLabel}>Điểm trung bình</Text>
            <Text style={styles.metaPillValue}>
              {stats.total ? `${stats.avg.toFixed(1)} / 5` : '—'}
            </Text>
          </View>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillLabel}>Số lượt đánh giá</Text>
            <Text style={styles.metaPillValue}>{stats.total}</Text>
          </View>
        </View>

        {/* DESCRIPTION */}
        {product.description ? (
          <>
            <Text style={styles.sectionTitle}>Mô tả chi tiết</Text>
            <Text style={styles.description}>{product.description}</Text>
          </>
        ) : null}

        {/* PRODUCT URL */}
        {product.productUrl ? (
          <>
            <Text style={styles.sectionTitle}>Link mua hàng</Text>
            <Text style={styles.linkText}>{product.productUrl}</Text>
          </>
        ) : null}
      </View>

      {/* REVIEWS LIST (tiêu biểu) */}
      <View style={styles.reviewSection}>
        <View style={styles.reviewHeaderRow}>
          <View>
            <Text style={styles.reviewTitle}>Đánh giá tiêu biểu</Text>
            <Text style={styles.reviewSubtitle}>
              {reviews.length} đánh giá gần đây
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('ProductReviews', { product })}
          >
            <Text style={styles.seeAllText}>Xem tất cả</Text>
          </TouchableOpacity>
        </View>

        {reviews.slice(0, 2).map(review => (
          <ReviewCard
            key={review.id}
            review={review}
            variant="simple"
            currentUserId={user?.uid}
          />
        ))}
      </View>

      {/* BOTTOM BUTTONS */}
      {user ? (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              isInWishlist && styles.secondaryBtnActive,
            ]}
            onPress={handleToggleWishlist}
            disabled={wishlistLoading}
          >
            <FontAwesome6
              name={isInWishlist ? 'heart' : 'heart'}
              size={16}
              color={
                isInWishlist ? theme.colors.primary : theme.colors.textMuted
              }
              iconStyle="solid"
              style={styles.wishlistIcon}
            />
            <Text
              style={[
                styles.secondaryBtnText,
                isInWishlist && styles.secondaryBtnTextActive,
              ]}
            >
              {isInWishlist ? 'Đã thêm' : 'Thêm vào wish-list'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate('ProductReviews', { product })}
          >
            <Text style={styles.primaryBtnText}>Viết đánh giá</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate('ProductReviews', { product })}
          >
            <Text style={styles.primaryBtnText}>Xem tất cả đánh giá</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

export default ProductDetail;

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: theme.colors.background },

    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.sm,
    },
    backBtn: {
      padding: theme.spacing.sm,
    },
    backIcon: {
      fontSize: 22,
      color: theme.colors.text,
    },
    headerTitle: {
      flex: 1,
      textAlign: 'center',
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
    },

    heroWrapper: {
      marginHorizontal: theme.spacing.lg,
      borderRadius: theme.radius.xl,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    productImg: { width: '100%', height: 320 },

    heroOverlayBottom: {
      position: 'absolute',
      bottom: 10,
      left: 10,
      right: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    ratingChip: {
      backgroundColor: 'rgba(0,0,0,0.65)',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
    },
    ratingChipText: {
      color: theme.colors.primary,
      fontWeight: '700',
      fontSize: 13,
    },
    categoryChip: {
      backgroundColor: 'rgba(7,8,22,0.8)',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.accent,
    },
    categoryChipText: {
      color: theme.colors.accent,
      fontSize: 12,
      fontWeight: '500',
    },

    imageCarousel: {
      width: '100%',
      height: 110,
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
    },
    smallImage: {
      width: 100,
      height: 100,
      marginRight: theme.spacing.sm,
      borderRadius: theme.radius.md,
    },

    infoBox: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
    },
    productName: {
      fontSize: 22,
      fontWeight: '700',
      color: theme.colors.text,
    },
    productPrice: {
      fontSize: 20,
      color: theme.colors.primary,
      marginVertical: 10,
      fontWeight: '700',
    },
    metaRow: {
      flexDirection: 'row',
      columnGap: theme.spacing.sm,
      marginTop: 4,
    },
    metaPill: {
      backgroundColor: theme.colors.surface,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: theme.radius.lg,
    },
    metaPillLabel: {
      fontSize: 10,
      color: theme.colors.textMuted,
    },
    metaPillValue: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.text,
    },
    sectionTitle: {
      marginTop: theme.spacing.lg,
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
    },
    description: {
      fontSize: 14,
      marginTop: 6,
      color: theme.colors.textMuted,
      lineHeight: 22,
    },
    linkText: {
      marginTop: 6,
      fontSize: 14,
      color: theme.colors.accent,
    },
    reviewSection: {
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.xl,
    },
    reviewHeaderRow: {
      marginBottom: theme.spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    reviewTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
    },
    reviewSubtitle: {
      marginTop: 4,
      fontSize: 12,
      color: theme.colors.textMuted,
    },
    seeAllText: {
      fontSize: 12,
      color: theme.colors.accent,
      fontWeight: '600',
    },
    reviewCard: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      marginBottom: theme.spacing.sm,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    reviewHeader: {
      flexDirection: 'row',
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.colors.chip,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: theme.spacing.md,
    },
    avatarText: {
      color: theme.colors.accent,
      fontWeight: '700',
      fontSize: 16,
    },
    reviewInfo: {
      flex: 1,
    },
    reviewNameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    reviewerName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    reviewRatingText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    reviewContent: {
      fontSize: 13,
      color: theme.colors.textMuted,
      lineHeight: 20,
    },
    mediaContainer: {
      marginTop: 10,
      rowGap: 8,
    },
    videoPreview: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#000',
      borderRadius: theme.radius.md,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    playButtonCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.12)',
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: 10,
    },
    playIcon: {
      color: '#fff',
      fontSize: 16,
    },
    mediaTextWrapper: {
      flex: 1,
      paddingVertical: 10,
      paddingRight: 10,
    },
    mediaTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#fff',
      marginBottom: 2,
    },
    mediaUrlText: {
      fontSize: 11,
      color: theme.colors.textMuted,
    },
    audioPreview: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    audioIconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 10,
    },
    audioBarWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 4,
    },
    audioBarFilled: {
      flex: 2,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.primary,
      marginRight: 4,
    },
    audioBarEmpty: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.borderSoft,
    },
    bottomBar: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingBottom: theme.spacing.lg,
    },
    secondaryBtn: {
      flex: 1,
      flexDirection: 'row',
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      paddingVertical: 12,
      marginRight: theme.spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.surface,
    },
    secondaryBtnActive: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primarySoft,
    },
    secondaryBtnText: {
      color: theme.colors.text,
      fontWeight: '600',
      fontSize: 14,
    },
    secondaryBtnTextActive: {
      color: theme.colors.primary,
    },
    wishlistIcon: {
      marginRight: 6,
    },
    primaryBtn: {
      flex: 1,
      borderRadius: theme.radius.lg,
      paddingVertical: 12,
      alignItems: 'center',
      backgroundColor: theme.colors.primary,
    },
    primaryBtnText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: 14,
    },
  }),
);
