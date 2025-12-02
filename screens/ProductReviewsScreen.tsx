import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types/rootStackParamList';
import { theme } from '../theme';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

type ProductReviewsRouteProp = RouteProp<RootStackParamList, 'ProductReviews'>;

interface ProductReviewsScreenProps {
  route: ProductReviewsRouteProp;
  navigation: any;
}

interface Review {
  id: string;
  userName: string;
  rating: number;
  content: string;
  mediaUrl?: string;
}

const ProductReviewsScreen: React.FC<ProductReviewsScreenProps> = ({
  route,
  navigation,
}) => {
  const { product } = route.params;

  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const mockReviews: Review[] = [
    {
      id: '1',
      userName: 'Yuki',
      rating: 5,
      content:
        'Figure chi tiết rất đẹp, màu sơn chuẩn như trong anime. Đóng gói chắc chắn.',
      mediaUrl: 'https://example.com/review-yuki.mp4',
    },
    {
      id: '2',
      userName: 'Kazu',
      rating: 4.5,
      content:
        'Chất lượng nhựa tốt, khớp đứng vững. Tuy nhiên base hơi đơn giản.',
      mediaUrl: 'https://example.com/review-kazu-audio.mp3',
    },
    {
      id: '3',
      userName: 'Miku',
      rating: 4,
      content:
        'Tổng thể ổn, phù hợp giá tiền. Nếu có thêm effect part thì sẽ hoàn hảo.',
    },
    {
      id: '4',
      userName: 'Ren',
      rating: 5,
      content: 'Shop giao nhanh, đóng gói cẩn thận. Rất đáng tiền!',
    },
  ];

  const handleSubmitReview = () => {
    if (!content.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập nội dung đánh giá.');
      return;
    }
    setSubmitting(true);

    setTimeout(() => {
      setSubmitting(false);
      setContent('');
      setMediaUrl('');
      Alert.alert(
        'Demo',
        'Đây mới chỉ là giao diện, đánh giá chưa được lưu lên server.',
      );
    }, 800);
  };

  const handlePickVideoFromLibrary = async () => {
    const result = await launchImageLibrary({
      mediaType: 'video',
      quality: 0.8,
    });
    if (result.didCancel) {
      return;
    }
    const asset = result.assets?.[0];
    if (asset?.uri) {
      setMediaUrl(asset.uri);
    }
  };

  const handleRecordVideo = async () => {
    const result = await launchCamera({
      mediaType: 'video',
      quality: 0.8,
    });
    if (result.didCancel) {
      return;
    }
    const asset = result.assets?.[0];
    if (asset?.uri) {
      setMediaUrl(asset.uri);
    }
  };

  const handlePickAudioDemo = () => {
    Alert.alert(
      'Demo audio',
      'Phần chọn file audio thực tế sẽ cần tích hợp thêm thư viện ghi âm / chọn file. Hiện tại chỉ là mô phỏng UI.',
    );
  };

  const renderRatingStars = (value: number, size: number = 20) => {
    const rounded = Math.round(value);
    return (
      <View style={styles.starRow}>
        {Array.from({ length: 5 }).map((_, index) => (
          <Text
            key={index}
            style={[
              styles.starIcon,
              {
                fontSize: size,
                opacity: index < rounded ? 1 : 0.25,
              },
            ]}
          >
            ★
          </Text>
        ))}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* HEADER */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerTitleWrapper}>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Đánh giá sản phẩm
            </Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {product.name}
            </Text>
          </View>
          <View style={styles.backBtn} />
        </View>

        {/* SUMMARY */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryLeft}>
            <Text style={styles.summaryScore}>4.8</Text>
            {renderRatingStars(4.8, 18)}
            <Text style={styles.summaryCount}>128 đánh giá</Text>
          </View>
          <View style={styles.summaryRight}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>5★</Text>
              <View style={styles.summaryBar}>
                <View style={[styles.summaryBarFill, { flex: 4 }]} />
                <View style={[styles.summaryBarEmpty, { flex: 1 }]} />
              </View>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>4★</Text>
              <View style={styles.summaryBar}>
                <View style={[styles.summaryBarFill, { flex: 3 }]} />
                <View style={[styles.summaryBarEmpty, { flex: 2 }]} />
              </View>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>3★</Text>
              <View style={styles.summaryBar}>
                <View style={[styles.summaryBarFill, { flex: 1 }]} />
                <View style={[styles.summaryBarEmpty, { flex: 4 }]} />
              </View>
            </View>
          </View>
        </View>

        {/* LIST REVIEWS */}
        <Text style={styles.sectionTitle}>Tất cả đánh giá</Text>
        {mockReviews.map(review => (
          <View key={review.id} style={styles.reviewCard}>
            <View style={styles.reviewHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {review.userName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.reviewInfo}>
                <View style={styles.reviewNameRow}>
                  <Text style={styles.reviewerName}>{review.userName}</Text>
                  <View style={styles.reviewRatingRow}>
                    {renderRatingStars(review.rating, 14)}
                    <Text style={styles.reviewRatingText}>
                      {review.rating.toFixed(1)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.reviewContent}>{review.content}</Text>
                {review.mediaUrl ? (
                  <Text style={styles.reviewMediaUrl} numberOfLines={1}>
                    {review.mediaUrl}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        ))}

        {/* WRITE REVIEW */}
        <View style={styles.writeSection}>
          <Text style={styles.sectionTitle}>Viết đánh giá của bạn</Text>

          <Text style={styles.label}>Nội dung đánh giá</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Chia sẻ cảm nhận của bạn về chất lượng, chi tiết, màu sơn, trải nghiệm sử dụng..."
            placeholderTextColor={theme.colors.textMuted}
            multiline
            value={content}
            onChangeText={setContent}
          />

          <Text style={styles.label}>Video hoặc audio (tuỳ chọn)</Text>

          <View style={styles.mediaButtonsRow}>
            <TouchableOpacity
              style={styles.mediaButton}
              onPress={handleRecordVideo}
            >
              <Text style={styles.mediaButtonText}>Quay video</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mediaButton}
              onPress={handlePickVideoFromLibrary}
            >
              <Text style={styles.mediaButtonText}>Chọn video</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.mediaButton}
              onPress={handlePickAudioDemo}
            >
              <Text style={styles.mediaButtonText}>Audio (demo)</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.smallHint}>
            Hoặc dán trực tiếp URL video / audio nếu đã có:
          </Text>
          <TextInput
            style={styles.input}
            placeholder="https://..."
            placeholderTextColor={theme.colors.textMuted}
            autoCapitalize="none"
            value={mediaUrl}
            onChangeText={setMediaUrl}
          />

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmitReview}
            disabled={submitting}
          >
            <Text style={styles.submitText}>
              {submitting ? 'Đang gửi...' : 'Gửi đánh giá (demo)'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProductReviewsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  backBtn: {
    padding: theme.spacing.sm,
  },
  backIcon: {
    fontSize: 22,
    color: theme.colors.text,
  },
  headerTitleWrapper: {
    flex: 1,
    marginHorizontal: theme.spacing.sm,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  summaryLeft: {
    width: 90,
    marginRight: theme.spacing.md,
  },
  summaryScore: {
    fontSize: 28,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  summaryCount: {
    marginTop: 4,
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  summaryRight: {
    flex: 1,
    justifyContent: 'center',
    rowGap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryLabel: {
    width: 26,
    fontSize: 12,
    color: theme.colors.text,
  },
  summaryBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryBarFill: {
    height: 5,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  summaryBarEmpty: {
    height: 5,
    borderRadius: 3,
    backgroundColor: theme.colors.borderSoft,
  },
  starRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  starIcon: {
    color: theme.colors.primary,
    marginRight: 2,
  },
  sectionTitle: {
    marginTop: theme.spacing.md,
    marginBottom: theme.spacing.sm,
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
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
  reviewRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewRatingText: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.primary,
    marginLeft: 4,
  },
  reviewContent: {
    fontSize: 13,
    color: theme.colors.textMuted,
    lineHeight: 20,
  },
  reviewMediaUrl: {
    marginTop: 4,
    fontSize: 11,
    color: theme.colors.accent,
  },
  writeSection: {
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.text,
    marginTop: theme.spacing.sm,
    marginBottom: 4,
  },
  mediaButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 8,
    rowGap: 8,
    marginBottom: 4,
  },
  mediaButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  mediaButtonText: {
    fontSize: 11,
    color: theme.colors.text,
    fontWeight: '500',
  },
  smallHint: {
    fontSize: 11,
    color: theme.colors.textMuted,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    color: theme.colors.text,
    backgroundColor: theme.colors.surface,
    fontSize: 13,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
});


