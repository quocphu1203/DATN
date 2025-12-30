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
import { makeThemedStyles } from '../theme';
import ProductCard from '../components/ProductCard';

const SearchResultScreen: React.FC<any> = ({ route, navigation }) => {
  const styles = useStyles();
  const initialKeyword = route.params?.keyword ?? '';

  const { products, loading } = useApprovedProducts();
  const reviewStats = useReviewStats();

  const [keyword, setKeyword] = useState(initialKeyword);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');

  // ✅ FILTER LOGIC
  const filteredProducts = useMemo(() => {
    // Đảm bảo chỉ hiển thị sản phẩm có approved = true
    let result = products.filter(p => p.approved === true);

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

    if (minRating !== null) {
      result = result.filter(p => {
        const avg = reviewStats[p.id]?.avg ?? 0;
        return avg >= minRating;
      });
    }

    return result;
  }, [products, keyword, minPrice, maxPrice, minRating, reviewStats]);

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={filteredProducts}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        // ✅ HEADER: search + filter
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
        // ✅ EMPTY / LOADING
        ListEmptyComponent={
          loading ? (
            <Text style={styles.textMuted}>Đang tải...</Text>
          ) : (
            <Text style={styles.textMuted}>Không tìm thấy sản phẩm</Text>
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

export default SearchResultScreen;

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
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
  }),
);
