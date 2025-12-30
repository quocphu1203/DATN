import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { Product } from '../types/product';
import { useTheme, makeThemedStyles } from '../theme';
import { deleteProduct, subscribeUserProducts } from '../api/products';
import { useReviewStats } from '../hooks/useReviewStats';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { DEFAULT_IMAGE } from '../utils/utils';

const MyProductsScreen: React.FC<any> = ({ navigation }) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const reviewStats = useReviewStats();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeUserProducts(
      user.uid,
      userProducts => {
        setProducts(userProducts);
        setLoading(false);
      },
      error => {
        setLoading(false);
        Alert.alert('Lỗi', error.message);
      },
    );

    return unsubscribe;
  }, [user]);

  const handleDelete = (productId: string) => {
    if (!user) {
      return;
    }
    Alert.alert('Xoá sản phẩm', 'Bạn có chắc chắn muốn xoá sản phẩm này?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteProduct(productId);
          } catch (error: any) {
            Alert.alert('Lỗi', error.message || 'Không thể xoá sản phẩm');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Product }) => {
    const stats = reviewStats[item.id];
    const isApproved = item.approved === true;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
        activeOpacity={0.7}
      >
        <Image
          source={
            item.images && item.images.length > 0
              ? { uri: item.images[0] }
              : item.imageUrl
              ? { uri: item.imageUrl }
              : { uri: DEFAULT_IMAGE }
          }
          style={styles.image}
          resizeMode="cover"
        />
        <View style={styles.info}>
          <View style={styles.headerRow}>
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            <View style={styles.actionIcons}>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() =>
                  navigation.navigate('EditProduct', { product: item })
                }
              >
                <FontAwesome6
                  name="pen-to-square"
                  size={16}
                  color={theme.colors.textMuted}
                  iconStyle="solid"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.iconBtn}
                onPress={() => handleDelete(item.id)}
              >
                <FontAwesome6
                  name="trash"
                  size={16}
                  color={theme.colors.textMuted}
                  iconStyle="solid"
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Status Badge */}
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusBadge,
                isApproved ? styles.statusApproved : styles.statusPending,
              ]}
            >
              <FontAwesome6
                name={isApproved ? 'circle-check' : 'clock'}
                size={12}
                color={isApproved ? '#10b981' : '#f59e0b'}
                iconStyle="solid"
              />
              <Text
                style={[
                  styles.statusText,
                  isApproved
                    ? styles.statusTextApproved
                    : styles.statusTextPending,
                ]}
              >
                {isApproved ? 'Đã duyệt' : 'Chờ duyệt'}
              </Text>
            </View>
          </View>

          {item.price ? <Text style={styles.price}>{item.price}</Text> : null}
          {item.categoryName ? (
            <Text style={styles.category}>{item.categoryName}</Text>
          ) : null}

          {/* Rating and Reviews */}
          {stats && stats.total > 0 ? (
            <View style={styles.metaRow}>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingText}>★ {stats.avg.toFixed(1)}</Text>
              </View>
              <Text style={styles.metaText}>{stats.total} đánh giá</Text>
            </View>
          ) : (
            <Text style={styles.noReviewsText}>Chưa có đánh giá</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.center}>
        <Text style={styles.emptyText}>
          Bạn cần đăng nhập để xem và quản lý bộ sưu tập merch của mình.
        </Text>
      </SafeAreaView>
    );
  }

  const approvedCount = products.filter(p => p.approved === true).length;
  const pendingCount = products.filter(p => p.approved !== true).length;

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER */}
      <View style={styles.header}>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.title}>Sản phẩm của tôi</Text>
          <Text style={styles.subtitle}>
            {products.length} sản phẩm • {approvedCount} đã duyệt •{' '}
            {pendingCount} chờ duyệt
          </Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.statsBtn}
            onPress={() => navigation.navigate('Statistics')}
          >
            <FontAwesome6
              name="chart-bar"
              size={18}
              color={theme.colors.primary}
              iconStyle="solid"
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => navigation.navigate('AddProductTab')}
          >
            <FontAwesome6
              name="plus"
              size={18}
              color={theme.colors.primary}
              iconStyle="solid"
            />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải sản phẩm...</Text>
        </View>
      ) : products.length === 0 ? (
        <View style={styles.emptyContainer}>
          <FontAwesome6
            name="box"
            size={64}
            color={theme.colors.textMuted}
            iconStyle="solid"
            style={styles.emptyIcon}
          />
          <Text style={styles.emptyTitle}>Chưa có sản phẩm nào</Text>
          <Text style={styles.emptyText}>
            Bắt đầu chia sẻ những món anime merch mà bạn yêu thích!
          </Text>
          <TouchableOpacity
            style={styles.emptyButton}
            onPress={() => navigation.navigate('AddProductTab')}
          >
            <Text style={styles.emptyButtonText}>+ Thêm sản phẩm đầu tiên</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

export default MyProductsScreen;

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    headerTitleContainer: {
      flex: 1,
    },
    headerActions: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
    },
    statsBtn: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.primarySoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    title: {
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.text,
    },
    subtitle: {
      marginTop: 4,
      fontSize: 12,
      color: theme.colors.textMuted,
    },
    addBtn: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: theme.colors.primarySoft,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    list: {
      padding: theme.spacing.lg,
    },
    card: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      marginBottom: theme.spacing.md,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      ...theme.shadow.soft,
    },
    image: {
      width: 120,
      height: 120,
    },
    info: {
      flex: 1,
      padding: theme.spacing.md,
      justifyContent: 'space-between',
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: theme.spacing.xs,
    },
    name: {
      flex: 1,
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginRight: theme.spacing.sm,
    },
    actionIcons: {
      flexDirection: 'row',
      alignItems: 'center',
      columnGap: 4,
    },
    iconBtn: {
      padding: 4,
    },
    statusRow: {
      marginBottom: theme.spacing.xs,
    },
    statusBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: theme.radius.sm,
      gap: 4,
    },
    statusApproved: {
      backgroundColor: '#d1fae5',
    },
    statusPending: {
      backgroundColor: '#fef3c7',
    },
    statusText: {
      fontSize: 11,
      fontWeight: '600',
    },
    statusTextApproved: {
      color: '#10b981',
    },
    statusTextPending: {
      color: '#f59e0b',
    },
    price: {
      marginTop: 4,
      fontSize: 16,
      color: theme.colors.primary,
      fontWeight: '700',
    },
    category: {
      marginTop: 4,
      fontSize: 12,
      color: theme.colors.primary,
      fontWeight: '600',
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: theme.spacing.sm,
      gap: 6,
    },
    ratingBadge: {
      backgroundColor: theme.colors.chip,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: theme.radius.sm,
    },
    ratingText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.colors.accent,
    },
    metaText: {
      fontSize: 11,
      color: theme.colors.textMuted,
    },
    noReviewsText: {
      marginTop: theme.spacing.sm,
      fontSize: 11,
      color: theme.colors.textMuted,
      fontStyle: 'italic',
    },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    loadingText: {
      marginTop: theme.spacing.md,
      color: theme.colors.textMuted,
      fontSize: 14,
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
    emptyTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: theme.spacing.sm,
    },
    emptyText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
      fontSize: 14,
      lineHeight: 20,
      marginBottom: theme.spacing.lg,
    },
    emptyButton: {
      backgroundColor: theme.colors.primary,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.lg,
    },
    emptyButtonText: {
      color: theme.colors.surface,
      fontWeight: '600',
      fontSize: 14,
    },
  }),
);
