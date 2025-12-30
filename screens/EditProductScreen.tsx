import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
  ToastAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types/rootStackParamList';
import { useAuth } from '../contexts/AuthContext';
import { useTheme, makeThemedStyles } from '../theme';
import { getCategories } from '../api/categories';
import { Category } from '../types/category';
import { updateProduct } from '../api/products';

type EditProductRouteProp = RouteProp<RootStackParamList, 'EditProduct'>;

interface EditProductScreenProps {
  route: EditProductRouteProp;
  navigation: any;
}

const EditProductScreen: React.FC<EditProductScreenProps> = ({
  route,
  navigation,
}) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { product } = route.params;
  const { user } = useAuth();

  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description || '');
  const [productUrl, setProductUrl] = useState(product.productUrl || '');
  const [price, setPrice] = useState(product.price || '');
  const [categoryId, setCategoryId] = useState<string | null>(
    product.categoryId || null,
  );
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const list = await getCategories();
        setCategories(list);
        if (!categoryId && list.length > 0) {
          setCategoryId(list[0].id);
        }
      } catch (error: any) {
        Alert.alert(
          'Lỗi',
          error?.message || 'Không thể tải danh mục, vui lòng thử lại.',
        );
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, [categoryId]);

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Bạn cần đăng nhập để sửa sản phẩm.');
      return;
    }

    if (!name || !description) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ tên và mô tả sản phẩm.');
      return;
    }

    setLoading(true);
    try {
      const selectedCategory = categories.find(cat => cat.id === categoryId);
      await updateProduct(product.id, {
        name,
        description,
        productUrl,
        price,
        categoryId: categoryId || null,
        categoryName: selectedCategory?.name || null,
      });

      const message =
        'Cập nhật sản phẩm thành công. Sản phẩm có thể cần duyệt lại.';
      Platform.OS === 'android'
        ? ToastAndroid.show(message, ToastAndroid.SHORT)
        : Alert.alert('Thành công', message);

      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể cập nhật sản phẩm.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerTextWrapper}>
            <Text style={styles.title}>Sửa sản phẩm</Text>
            <Text style={styles.subtitle} numberOfLines={1}>
              {product.name}
            </Text>
          </View>
          <View style={styles.backBtn} />
        </View>

        <Text style={styles.noticeText}>
          Hiện tại chỉ hỗ trợ sửa thông tin cơ bản (tên, mô tả, giá, danh mục,
          link). Ảnh sẽ giữ nguyên như cũ.
        </Text>

        {/* Tên sản phẩm */}
        <Text style={styles.label}>Tên sản phẩm</Text>
        <TextInput
          style={styles.input}
          placeholder="Tên sản phẩm"
          placeholderTextColor={theme.colors.textMuted}
          value={name}
          onChangeText={setName}
        />

        {/* Danh mục */}
        <Text style={styles.label}>Danh mục</Text>
        <View style={styles.categoryRow}>
          {loadingCategories ? (
            <Text style={styles.loadingText}>Đang tải danh mục...</Text>
          ) : (
            categories.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  categoryId === cat.id && styles.categoryChipActive,
                ]}
                onPress={() => setCategoryId(cat.id)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    categoryId === cat.id && styles.categoryChipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Giá */}
        <Text style={styles.label}>Giá</Text>
        <TextInput
          style={styles.input}
          placeholder="Ví dụ: 1.200.000đ"
          placeholderTextColor={theme.colors.textMuted}
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
        />

        {/* URL sản phẩm */}
        <Text style={styles.label}>Đường dẫn sản phẩm</Text>
        <TextInput
          style={styles.input}
          placeholder="https://..."
          placeholderTextColor={theme.colors.textMuted}
          value={productUrl}
          onChangeText={setProductUrl}
          autoCapitalize="none"
        />

        {/* Mô tả */}
        <Text style={styles.label}>Mô tả</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Mô tả chi tiết sản phẩm..."
          placeholderTextColor={theme.colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.surface} />
          ) : (
            <Text style={styles.submitText}>Lưu thay đổi</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default EditProductScreen;
const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scroll: {
      padding: theme.spacing.md,
      paddingBottom: theme.spacing.xl,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: theme.spacing.md,
    },
    backBtn: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
    },
    backIcon: {
      fontSize: 22,
      color: theme.colors.text,
    },
    headerTextWrapper: {
      flex: 1,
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
    noticeText: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginBottom: theme.spacing.sm,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 4,
      color: theme.colors.text,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 10,
      marginBottom: theme.spacing.sm,
      color: theme.colors.text,
      backgroundColor: theme.colors.surface,
    },
    textArea: {
      minHeight: 110,
      textAlignVertical: 'top',
    },
    categoryRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: theme.spacing.sm,
    },
    categoryChip: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    categoryChipActive: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primarySoft,
    },
    categoryChipText: {
      color: theme.colors.text,
      fontWeight: '600',
    },
    categoryChipTextActive: {
      color: theme.colors.primary,
    },
    loadingText: {
      color: theme.colors.textMuted,
      marginBottom: theme.spacing.sm,
    },
    submitButton: {
      marginTop: theme.spacing.lg,
      backgroundColor: theme.colors.primary,
      paddingVertical: theme.spacing.md,
      borderRadius: theme.radius.md,
      alignItems: 'center',
    },
    submitText: {
      color: theme.colors.surface,
      fontWeight: '700',
      fontSize: 16,
    },
  }),
);
