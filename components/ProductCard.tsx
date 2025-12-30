import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Product } from '../types/product';
import { useTheme, Theme } from '../theme';
import { DEFAULT_IMAGE } from '../utils/utils';

interface ProductCardProps {
  product: Product;
  onPress: () => void;
  reviewStats?: Record<
    string,
    {
      avg: number;
      total: number;
    }
  >;
  style?: any;
  cardStyle?: 'grid' | 'list';
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onPress,
  reviewStats,
  style,
  cardStyle = 'grid',
}) => {
  const { theme } = useTheme();
  const getImageSource = () => {
    if (product.images && product.images.length > 0) {
      return { uri: product.images[0] };
    }
    if (product.imageUrl) {
      return { uri: product.imageUrl };
    }
    return { uri: DEFAULT_IMAGE };
  };

  const rating = reviewStats?.[product.id];

  if (cardStyle === 'list') {
    return (
      <TouchableOpacity
        style={[styles(theme).listCard, style]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <Image source={getImageSource()} style={styles(theme).listImage} />
        <View style={styles(theme).listContent}>
          <Text style={styles(theme).listName} numberOfLines={2}>
            {product.name}
          </Text>
          {product.price ? (
            <Text style={styles(theme).listPrice}>{product.price}</Text>
          ) : null}
          {product.categoryName ? (
            <Text style={styles(theme).listCategory}>
              {product.categoryName}
            </Text>
          ) : null}
          <View style={styles(theme).ratingRow}>
            <Text style={styles(theme).ratingBadge}>
              ★ {rating ? rating.avg.toFixed(1) : '—'}
            </Text>
            <Text style={styles(theme).ratingText}>
              {rating?.total ?? 0} đánh giá
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles(theme).gridCard, style]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Image
        source={getImageSource()}
        style={styles(theme).gridImage}
        resizeMode="cover"
      />
      <View style={styles(theme).gridContent}>
        <Text style={styles(theme).gridName} numberOfLines={2}>
          {product.name}
        </Text>
        {product.price ? (
          <Text style={styles(theme).gridPrice}>{product.price}</Text>
        ) : null}
        {product.categoryName ? (
          <Text style={styles(theme).gridCategory}>{product.categoryName}</Text>
        ) : null}
        <View style={styles(theme).ratingRow}>
          <Text style={styles(theme).ratingBadge}>
            ★ {rating ? rating.avg.toFixed(1) : '—'}
          </Text>
          <Text style={styles(theme).ratingText}>
            {rating?.total ?? 0} đánh giá
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default ProductCard;

const styles = (theme: Theme) =>
  StyleSheet.create({
    // Grid style (2 columns)
    gridCard: {
      width: '48%',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: 8,
      marginBottom: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      overflow: 'hidden',
      ...theme.shadow.soft,
    },
    gridImage: {
      width: '100%',
      height: 150,
      borderRadius: theme.radius.md,
    },
    gridContent: {
      marginTop: 8,
    },
    gridName: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
    },
    gridPrice: {
      color: theme.colors.primary,
      fontWeight: '700',
      marginTop: 4,
      fontSize: 13,
    },
    gridCategory: {
      marginTop: 4,
      color: theme.colors.textMuted,
      fontSize: 12,
    },

    // List style (full width)
    listCard: {
      flexDirection: 'row',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      marginBottom: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      ...theme.shadow.soft,
    },
    listImage: {
      width: 100,
      height: 100,
      borderRadius: theme.radius.md,
      marginRight: theme.spacing.md,
    },
    listContent: {
      flex: 1,
      justifyContent: 'space-between',
    },
    listName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 4,
    },
    listPrice: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    listCategory: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginBottom: 4,
    },

    // Common styles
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
  });
