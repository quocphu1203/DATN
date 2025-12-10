import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApprovedProducts } from '../hooks/useApprovedProducts';
import { useReviewStats } from '../hooks/useReviewStats';
import { theme } from '../theme';
import { DEFAULT_IMAGE } from '../utils/utils';

const SearchResultScreen: React.FC<any> = ({ route, navigation }) => {
  const initialKeyword = route.params?.keyword ?? '';

  const { products, loading } = useApprovedProducts();
  const reviewStats = useReviewStats();

  const [keyword, setKeyword] = useState(initialKeyword);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);

  // ✅ FILTER LOGIC
  const filteredProducts = useMemo(() => {
    let result = [...products];

    if (keyword.trim()) {
      const k = keyword.toLowerCase();
      result = result.filter(p => p.name?.toLowerCase().includes(k));
    }

    if (category) {
      result = result.filter(p => p.categoryName === category);
    }

    if (maxPrice !== null) {
      result = result.filter(p => Number(p.price) <= maxPrice);
    }

    if (minRating !== null) {
      result = result.filter(p => {
        const avg = reviewStats[p.id]?.avg ?? 0;
        return avg >= minRating;
      });
    }

    return result;
  }, [products, keyword, category, maxPrice, minRating, reviewStats]);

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

            {/* FILTERS */}
            <View style={styles.filterRow}>
              {[3, 4].map(star => (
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
          <TouchableOpacity
            style={styles.gridCard}
            onPress={() =>
              navigation.navigate('ProductDetail', { product: item })
            }
          >
            <Image
              source={{ uri: item.imageUrl || DEFAULT_IMAGE }}
              style={styles.gridImage}
            />

            <Text numberOfLines={2} style={styles.gridName}>
              {item.name}
            </Text>

            <Text style={styles.gridPrice}>{item.price}</Text>

            <Text style={styles.gridRating}>
              ⭐ {reviewStats[item.id]?.avg?.toFixed(1) ?? '—'} (
              {reviewStats[item.id]?.total ?? 0})
            </Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.content}
      />
    </SafeAreaView>
  );
};

export default SearchResultScreen;

const styles = StyleSheet.create({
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
  },

  row: {
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },

  gridCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    width: '48%',
    padding: 10,
  },

  gridImage: {
    width: '100%',
    height: 120,
    borderRadius: 8,
  },

  gridName: {
    marginTop: 6,
    fontWeight: '600',
    fontSize: 14,
    color: theme.colors.text,
  },

  gridPrice: {
    marginTop: 4,
    color: theme.colors.primary,
    fontWeight: '600',
  },

  gridRating: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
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
