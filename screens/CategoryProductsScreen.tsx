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
import { theme } from '../theme';
import ProductCard from '../components/ProductCard';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';

const CategoryProductsScreen: React.FC<any> = ({ route, navigation }) => {
  const { categoryId, categoryName } = route.params || {};

  const { products, loading } = useApprovedProducts();
  const reviewStats = useReviewStats();

  const [keyword, setKeyword] = useState('');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [minRating, setMinRating] = useState<number | null>(null);

  // Filter products by category and other filters
  const filteredProducts = useMemo(() => {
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

    // Filter by rating
    if (minRating !== null) {
      result = result.filter(p => {
        const avg = reviewStats[p.id]?.avg ?? 0;
        return avg >= minRating;
      });
    }

    return result;
  }, [
    products,
    categoryId,
    keyword,
    minPrice,
    maxPrice,
    minRating,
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
              placeholderTextColor={styles.placeholderTextColor.color}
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
                  placeholderTextColor={styles.placeholderTextColor.color}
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
                  placeholderTextColor={styles.placeholderTextColor.color}
                />
              </View>
            </View>

            {/* RATING FILTERS */}
            <View style={styles.filterRow}>
              {[3, 4, 5].map(star => (
                <TouchableOpacity
                  key={star}
                  style={[
                    styles.filterBtn,
                    minRating === star && styles.filterBtnActive,
                  ]}
                  onPress={() => setMinRating(minRating === star ? null : star)}
                >
                  <Text style={styles.filterBtnText}>⭐ {star}+</Text>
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

const styles = StyleSheet.create({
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
  row: {
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  textMuted: {
    textAlign: 'center',
    color: theme.colors.textMuted,
    marginTop: 20,
  },
  placeholderTextColor: {
    color: theme.colors.textMuted,
  },
});
