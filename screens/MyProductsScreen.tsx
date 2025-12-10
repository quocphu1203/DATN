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
import { theme } from '../theme';
import { deleteProduct, subscribeUserProducts } from '../api/products';

const MyProductsScreen: React.FC<any> = ({ navigation }) => {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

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
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ProductDetail', { product: item })}
      >
        <Image
          source={
            item.images && item.images.length > 0
              ? { uri: item.images[0] }
              : item.imageUrl
              ? { uri: item.imageUrl }
              : {
                  uri: 'https://placehold.co/200x200.png?text=No+Image',
                }
          }
          style={styles.image}
        />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {item.name}
          </Text>
          {item.price ? <Text style={styles.price}>{item.price}</Text> : null}
          {item.categoryName ? (
            <Text style={styles.category}>{item.categoryName}</Text>
          ) : null}
          {item.description ? (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <Text style={styles.badge}>★ 4.8</Text>
            <Text style={styles.metaText}>128 đánh giá</Text>
          </View>
        </View>
        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={() => handleDelete(item.id)}
        >
          <Text style={styles.deleteText}>×</Text>
        </TouchableOpacity>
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

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <View>
          <Text style={styles.title}>Bộ sưu tập của tôi</Text>
          <Text style={styles.subtitle}>Quản lý các merch bạn đã chia sẻ</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('AddProduct')}>
          <Text style={styles.addBtn}>+ Thêm</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : products.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Chưa có sản phẩm nào. Bắt đầu chia sẻ những món anime merch mà bạn
            yêu thích!
          </Text>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}
    </SafeAreaView>
  );
};

export default MyProductsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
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
    fontSize: 14,
    color: theme.colors.primary,
    fontWeight: '600',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.primary,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  image: {
    width: 90,
    height: 90,
  },
  info: {
    flex: 1,
    padding: 10,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  price: {
    marginTop: 4,
    color: theme.colors.primary,
    fontWeight: '700',
  },
  description: {
    marginTop: 4,
    fontSize: 12,
    color: theme.colors.textMuted,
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
    marginTop: 6,
  },
  badge: {
    backgroundColor: theme.colors.chip,
    color: theme.colors.accent,
    borderRadius: theme.radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 11,
    marginRight: 6,
  },
  metaText: {
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  deleteBtn: {
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.danger,
  },
  deleteText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 18,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyText: {
    color: theme.colors.textMuted,
    textAlign: 'center',
    fontSize: 14,
  },
  backBtn: {
    padding: theme.spacing.sm,
  },
  backIcon: {
    fontSize: 22,
    color: theme.colors.text,
  },
});
