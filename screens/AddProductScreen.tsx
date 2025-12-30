import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  ToastAndroid,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { useTheme, Theme } from '../theme';
import {
  createProductWithUrls,
  deleteProductImageNow,
  uploadProductImageNow,
} from '../api/products';
import { getCategories } from '../api/categories';
import { Category } from '../types/category';

const AddProductScreen: React.FC<any> = ({ navigation }) => {
  const { user } = useAuth();
  const { theme } = useTheme();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [thumbImage, setThumbImage] = useState<{
    url: string;
    path: string;
  } | null>(null);
  const [images, setImages] = useState<
    {
      url: string;
      path: string;
    }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);

  useEffect(() => {
    const fetchCategories = async () => {
      setLoadingCategories(true);
      try {
        const list = await getCategories();
        setCategories(list);
        if (list.length > 0 && !categoryId) {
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

  const handlePickThumb = async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Bạn cần đăng nhập để thêm sản phẩm.');
      return;
    }

    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      selectionLimit: 1,
    });

    if (result.didCancel) {
      return;
    }

    const asset = result.assets?.[0];
    if (asset?.uri) {
      try {
        setUploadingThumb(true);
        // xoá thumbnail cũ nếu có
        if (thumbImage?.path) {
          await deleteProductImageNow(thumbImage.path);
        }
        const uploaded = await uploadProductImageNow({
          uri: asset.uri,
          userId: user.uid,
          kind: 'thumb',
        });
        setThumbImage(uploaded);
      } catch (e: any) {
        Alert.alert(
          'Lỗi',
          e?.message || 'Không thể upload ảnh thumbnail, vui lòng thử lại.',
        );
      } finally {
        setUploadingThumb(false);
      }
    }
  };

  const handleRemoveThumb = async () => {
    if (thumbImage?.path) {
      await deleteProductImageNow(thumbImage.path);
    }
    setThumbImage(null);
  };

  const handlePickImages = async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Bạn cần đăng nhập để thêm sản phẩm.');
      return;
    }

    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
      selectionLimit: 0, // 0 hoặc undefined = cho phép nhiều ảnh
    });

    if (result.didCancel) {
      return;
    }

    const assets = result.assets || [];
    const validAssets = assets.filter(a => !!a.uri);
    if (validAssets.length === 0) return;

    try {
      setUploadingImages(true);

      // Xoá toàn bộ ảnh cũ trước khi chọn lại
      await Promise.all(images.map(img => deleteProductImageNow(img.path)));

      const uploadedList = [];
      for (let i = 0; i < validAssets.length; i++) {
        const asset = validAssets[i];
        const uploaded = await uploadProductImageNow({
          uri: asset.uri as string,
          userId: user.uid,
          kind: 'image',
        });
        uploadedList.push(uploaded);
      }

      setImages(uploadedList);
    } catch (e: any) {
      Alert.alert(
        'Lỗi',
        e?.message || 'Không thể upload ảnh sản phẩm, vui lòng thử lại.',
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const handleRemoveImageAt = async (index: number) => {
    const target = images[index];
    if (target?.path) {
      await deleteProductImageNow(target.path);
    }
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Bạn cần đăng nhập để thêm sản phẩm.');
      return;
    }

    if (!name || !description) {
      Alert.alert('Lỗi', 'Vui lòng nhập đầy đủ tên và mô tả sản phẩm.');
      return;
    }

    if (!categoryId) {
      Alert.alert('Lỗi', 'Vui lòng chọn danh mục cho sản phẩm.');
      return;
    }

    setLoading(true);
    try {
      const selectedCategory = categories.find(cat => cat.id === categoryId);
      await createProductWithUrls({
        userId: user.uid,
        name,
        description,
        productUrl,
        price,
        categoryId,
        categoryName: selectedCategory?.name || null,
        thumbUrl: thumbImage?.url || null,
        imageUrls: images.map(img => img.url),
      });

      Platform.OS === 'android'
        ? ToastAndroid.show('Thêm sản phẩm thành cong', ToastAndroid.SHORT)
        : Alert.alert('Thành công', 'Thêm sản phẩm thành cong.');

      setName('');
      setDescription('');
      setProductUrl('');
      setPrice('');
      setCategoryId(categories[0]?.id || null);
      setThumbImage(null);
      setImages([]);

      // Navigate to MyProductsTab after successful add
      navigation.navigate('MyProductsTab');
    } catch (error: any) {
      Alert.alert('Lỗi', error.message || 'Không thể thêm sản phẩm.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles(theme).container}>
      <ScrollView contentContainerStyle={styles(theme).scroll}>
        <View style={styles(theme).header}>
          <Text style={styles(theme).title}>Thêm anime merch</Text>
          <Text style={styles(theme).subtitle}>
            Chia sẻ figure, poster, phụ kiện anime mà bạn yêu thích
          </Text>
        </View>

        {/* Ảnh thumbnail */}
        <View style={styles(theme).block}>
          <Text style={styles(theme).blockTitle}>Ảnh thumbnail</Text>
          <TouchableOpacity
            style={styles(theme).imagePicker}
            activeOpacity={0.8}
            onPress={handlePickThumb}
          >
            {uploadingThumb ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : thumbImage ? (
              <>
                <Image
                  source={{ uri: thumbImage.url }}
                  style={styles(theme).thumbPreview}
                />
                <TouchableOpacity
                  style={styles(theme).removeBadge}
                  onPress={handleRemoveThumb}
                >
                  <Text style={styles(theme).removeText}>✕</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Text style={styles(theme).imagePickerText}>
                Chạm để chọn ảnh thumbnail nổi bật
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Danh sách ảnh sản phẩm */}
        <View style={styles(theme).block}>
          <Text style={styles(theme).blockTitle}>Bộ sưu tập ảnh sản phẩm</Text>
          <View style={styles(theme).imagePicker}>
            {uploadingImages ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : images.length > 0 ? (
              <ScrollView
                horizontal
                nestedScrollEnabled
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles(theme).imageScrollContent}
              >
                {images.map((img, index) => (
                  <View key={index} style={styles(theme).imageItemWrapper}>
                    <Image
                      source={{ uri: img.url }}
                      style={styles(theme).imagePreview}
                    />
                    <TouchableOpacity
                      style={styles(theme).removeBadgeSmall}
                      onPress={() => handleRemoveImageAt(index)}
                    >
                      <Text style={styles(theme).removeText}>✕</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles(theme).imagePickerText}>
                Chưa có ảnh. Nhấn nút bên dưới để chọn thêm nhiều góc chụp.
              </Text>
            )}
          </View>
          <TouchableOpacity
            style={styles(theme).secondaryButton}
            activeOpacity={0.8}
            onPress={handlePickImages}
          >
            <Text style={styles(theme).secondaryButtonText}>
              {images.length > 0
                ? 'Chọn lại ảnh sản phẩm'
                : 'Chọn ảnh sản phẩm'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Tên sản phẩm */}
        <Text style={styles(theme).label}>Tên sản phẩm</Text>
        <TextInput
          style={styles(theme).input}
          placeholder="Ví dụ: Figure Gojo Satoru 1/7 Scale"
          placeholderTextColor={theme.colors.textMuted}
          value={name}
          onChangeText={setName}
        />

        {/* Danh mục */}
        <Text style={styles(theme).label}>Danh mục</Text>
        <View style={styles(theme).categoryRow}>
          {loadingCategories ? (
            <Text style={styles(theme).loadingText}>Đang tải danh mục...</Text>
          ) : (
            categories.map(cat => (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles(theme).categoryChip,
                  categoryId === cat.id && styles(theme).categoryChipActive,
                ]}
                onPress={() => setCategoryId(cat.id)}
              >
                <Text
                  style={[
                    styles(theme).categoryChipText,
                    categoryId === cat.id &&
                      styles(theme).categoryChipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Giá */}
        <Text style={styles(theme).label}>Giá (tuỳ chọn)</Text>
        <TextInput
          style={styles(theme).input}
          placeholder="Ví dụ: 1.200.000đ"
          placeholderTextColor={theme.colors.textMuted}
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
        />

        {/* URL sản phẩm */}
        <Text style={styles(theme).label}>Đường dẫn sản phẩm (tuỳ chọn)</Text>
        <TextInput
          style={styles(theme).input}
          placeholder="https://..."
          placeholderTextColor={theme.colors.textMuted}
          value={productUrl}
          onChangeText={setProductUrl}
          autoCapitalize="none"
        />

        {/* Mô tả */}
        <Text style={styles(theme).label}>Mô tả</Text>
        <TextInput
          style={[styles(theme).input, styles(theme).textArea]}
          placeholder="Chia sẻ cảm nhận, chất lượng, chi tiết nhân vật, hãng sản xuất..."
          placeholderTextColor={theme.colors.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
        />

        <TouchableOpacity
          style={styles(theme).submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles(theme).submitText}>Lưu merch</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AddProductScreen;

const styles = (theme: Theme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    scroll: {
      padding: 16,
      paddingBottom: 32,
    },
    header: {
      marginBottom: 16,
    },
    title: {
      fontSize: 22,
      fontWeight: '700',
      color: theme.colors.text,
    },
    subtitle: {
      marginTop: 4,
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    block: {
      marginBottom: 16,
    },
    blockTitle: {
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 6,
      color: theme.colors.text,
    },
    imagePicker: {
      height: 140,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 16,
      overflow: 'hidden',
    },
    thumbPreview: {
      width: '100%',
      height: '100%',
    },
    imageScrollContent: {
      alignItems: 'center',
      paddingHorizontal: 10,
    },
    imagePreview: {
      width: 80,
      height: 80,
      borderRadius: 10,
    },
    imageItemWrapper: {
      width: 90,
      height: 90,
      marginRight: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    imagePickerText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
      fontSize: 13,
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
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 10,
      marginBottom: 12,
      color: theme.colors.text,
      backgroundColor: theme.colors.surface,
    },
    categoryRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: 12,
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
    textArea: {
      minHeight: 110,
      textAlignVertical: 'top',
    },
    loadingText: {
      color: theme.colors.textMuted,
      marginBottom: 12,
    },
    submitButton: {
      marginTop: 20,
      backgroundColor: theme.colors.primary,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
    },
    submitText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: 16,
    },
    secondaryButton: {
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.primary,
      marginTop: 4,
    },
    secondaryButtonText: {
      color: theme.colors.primary,
      fontWeight: '600',
      fontSize: 13,
    },
    removeBadge: {
      position: 'absolute',
      top: 8,
      right: 8,
      width: 28,
      height: 28,
      borderRadius: 14,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    removeBadgeSmall: {
      position: 'absolute',
      top: 6,
      right: 6,
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: 'rgba(0,0,0,0.55)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    removeText: {
      color: '#fff',
      fontSize: 14,
      fontWeight: 'bold',
    },
  });
