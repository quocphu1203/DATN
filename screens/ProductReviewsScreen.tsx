import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  ToastAndroid,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types/rootStackParamList';
import { theme } from '../theme';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { useAuth } from '../contexts/AuthContext';
import {
  addReview,
  deleteReview,
  listenReviewsByProduct,
  updateReview,
} from '../api/review';
import { Review } from '../types/review';
import { uploadAudioForTranscribe } from '../api/transcribe';
import { uploadReviewMedia } from '../api/reviewMedia';
import { predictSentimentFromText } from '../api/sentimentPredict';
import { pickAudioFile } from '../utils/pickAudioFile';
import Sound from 'react-native-nitro-sound';
import { startRecording, stopRecording } from '../utils/audioRecorder';

type ProductReviewsRouteProp = RouteProp<RootStackParamList, 'ProductReviews'>;

interface ProductReviewsScreenProps {
  route: ProductReviewsRouteProp;
  navigation: any;
}

const ProductReviewsScreen: React.FC<ProductReviewsScreenProps> = ({
  route,
  navigation,
}) => {
  const { product } = route.params;
  const { user } = useAuth();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [openMenuReviewId, setOpenMenuReviewId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState('00:00');
  const [transcribing, setTranscribing] = useState(false);
  const [selectedAudioFile, setSelectedAudioFile] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [playingReviewId, setPlayingReviewId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);

  const stats = React.useMemo(() => {
    if (!reviews.length) {
      return {
        avg: 0,
        total: 0,
        countHigh: 0,
        countMid: 0,
        countLow: 0,
      };
    }

    const total = reviews.length;
    const sum = reviews.reduce((acc, cur) => acc + (cur.rating || 0), 0);
    const countHigh = reviews.filter(r => r.rating > 4).length;
    const countMid = reviews.filter(r => r.rating >= 3 && r.rating <= 4).length;
    const countLow = reviews.filter(r => r.rating < 3).length;

    return {
      avg: sum / total,
      total,
      countHigh,
      countMid,
      countLow,
    };
  }, [reviews]);

  const deriveSentimentFromScore = (score?: number) => {
    if (typeof score !== 'number') return undefined;
    if (score > 0.6) return 'positive';
    if (score < 0.4) return 'negative';
    return 'neutral';
  };

  React.useEffect(() => {
    return () => {
      // cleanup player khi rời màn
      Sound.stopPlayer().catch(() => {});
      Sound.removePlayBackListener?.();
      Sound.removePlaybackEndListener?.();
    };
  }, []);

  React.useEffect(() => {
    const unsubscribe = listenReviewsByProduct(product.id, setReviews);
    return () => {
      typeof unsubscribe === 'function' && unsubscribe();
    };
  }, [product.id]);

  const handleSubmitReview = async () => {
    if (!user) {
      Alert.alert('Thông báo', 'Bạn cần đăng nhập để đánh giá.');
      return;
    }
    setSubmitting(true);
    setTranscribing(true);

    try {
      const userContent = content.trim();
      let finalMediaUrl = mediaUrl || undefined;
      let transcribedText = '';
      let audioPredict:
        | {
            sentiment?: Review['sentiment'];
            sentimentScore?: number;
          }
        | undefined;
      let textPredict:
        | {
            sentiment?: Review['sentiment'];
            sentimentScore?: number;
          }
        | undefined;

      // Nếu có audio đã chọn, upload + transcribe + predict
      if (selectedAudioFile) {
        const [downloadUrl, transcribeResult] = await Promise.all([
          uploadReviewMedia({
            uri: selectedAudioFile.uri,
            name: selectedAudioFile.name,
            mimeType: selectedAudioFile.type,
            productId: product.id,
            userId: user?.uid,
          }),
          uploadAudioForTranscribe(selectedAudioFile),
        ]);

        finalMediaUrl = downloadUrl;
        transcribedText = transcribeResult.transcription || '';

        const sent = await predictSentimentFromText(
          transcribedText || userContent,
        );
        audioPredict = {
          sentiment: sent.sentiment,
          sentimentScore: sent.sentimentScore,
        };
      }

      // Nếu người dùng nhập text, predict riêng text đó
      if (userContent) {
        const sent = await predictSentimentFromText(userContent);
        textPredict = {
          sentiment: sent.sentiment,
          sentimentScore: sent.sentimentScore,
        };
      }

      // Gộp score (nếu cả audio & text có predict)
      const scores = [
        audioPredict?.sentimentScore,
        textPredict?.sentimentScore,
      ].filter(s => typeof s === 'number') as number[];

      const combinedScore =
        scores.length === 0
          ? undefined
          : scores.reduce((a, b) => a + b, 0) / scores.length;

      const sentimentData =
        typeof combinedScore === 'number'
          ? {
              sentimentScore: combinedScore,
              sentiment: deriveSentimentFromScore(combinedScore),
            }
          : audioPredict || textPredict || {};

      // Chỉ lưu content do người dùng nhập; nếu không nhập để rỗng
      const finalContent = userContent ? content : '';

      if (editingReviewId) {
        await updateReview(product.id, editingReviewId, {
          content: finalContent,
          mediaUrl: finalMediaUrl,
          ...sentimentData,
        });
      } else {
        await addReview(product.id, {
          productId: product.id, // có cũng được, sẽ bị override
          userId: user.uid,
          userName: user.displayName ?? 'Ẩn danh',
          rating: 5,
          content: finalContent,
          mediaUrl: finalMediaUrl,
          ...sentimentData,
        });
      }

      setContent('');
      setMediaUrl('');
      setSelectedAudioFile(null);
      setEditingReviewId(null);

      Platform.OS === 'android'
        ? ToastAndroid.show(
            editingReviewId ? 'Cập nhật thành công' : 'Đánh giá thành công',
            ToastAndroid.SHORT,
          )
        : Alert.alert(
            'Thành công',
            editingReviewId
              ? 'Cập nhật đánh giá thành công.'
              : 'Đánh giá thành công.',
          );

      navigation.goBack();
    } catch (error: any) {
      Alert.alert('Lỗi', error?.message || 'Không thể gửi đánh giá.');
    } finally {
      setSubmitting(false);
      setTranscribing(false);
    }
  };

  const handleStartRecordAudio = async () => {
    try {
      setIsRecording(true);

      await startRecording(e => {
        setRecordTime(Sound.mmssss(Math.floor(e.currentPosition)));
      });
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể bắt đầu ghi âm' + (e as Error).message);
      setIsRecording(false);
    }
  };

  const handleStopRecordAudio = async () => {
    try {
      setIsRecording(false);

      const audioPath = await stopRecording();
      if (!audioPath) return;

      setSelectedAudioFile({
        uri: audioPath,
        name: 'record.m4a',
        type: 'audio/m4a',
      });
    } catch (e) {
      console.error(e);
      Alert.alert('Lỗi', 'Không thể xử lý ghi âm');
    }
  };

  const handleEdit = (review: Review) => {
    setEditingReviewId(review.id);
    setContent(review.content);
    setMediaUrl(review.mediaUrl || '');
    setOpenMenuReviewId(null);
  };

  const handleDelete = (review: Review) => {
    setOpenMenuReviewId(null);
    Alert.alert('Xoá đánh giá', 'Bạn có chắc muốn xoá đánh giá này?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Xoá',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteReview(product.id, review.id);
            if (editingReviewId === review.id) {
              setEditingReviewId(null);
              setContent('');
              setMediaUrl('');
            }
          } catch (error: any) {
            Alert.alert('Lỗi', error?.message || 'Không thể xoá đánh giá.');
          }
        },
      },
    ]);
  };

  const formatTime = (ms: number) => {
    if (!Number.isFinite(ms) || ms < 0) return '0:00';
    const totalSeconds = Math.floor(ms / 1000);
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleTogglePlayAudio = async (review: Review) => {
    if (!review.mediaUrl) return;
    try {
      // Nếu đang play cùng review -> stop
      if (playingReviewId === review.id && isPlaying) {
        await Sound.stopPlayer();
        setPlayingReviewId(null);
        setIsPlaying(false);
        setPlaybackPosition(0);
        return;
      }

      // stop cái đang play trước đó (nếu có)
      await Sound.stopPlayer().catch(() => {});
      Sound.removePlayBackListener?.();
      Sound.removePlaybackEndListener?.();

      await Sound.startPlayer(review.mediaUrl);
      Sound.addPlayBackListener?.(meta => {
        setPlaybackDuration(meta.duration);
        setPlaybackPosition(meta.currentPosition);
      });
      Sound.addPlaybackEndListener?.(() => {
        setIsPlaying(false);
        setPlayingReviewId(null);
        setPlaybackPosition(0);
      });

      setPlayingReviewId(review.id);
      setIsPlaying(true);
    } catch (e) {
      console.error(e);
      Alert.alert('Lỗi', 'Không thể phát audio');
      setPlayingReviewId(null);
      setIsPlaying(false);
      setPlaybackPosition(0);
    }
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

  const handlePickAudio = async () => {
    try {
      const audio = await pickAudioFile();
      if (!audio) return;

      setSelectedAudioFile(audio);
    } catch (e) {
      Alert.alert('Lỗi', 'Không thể xử lý file audio');
      console.error(e);
    }
  };

  const renderStatRow = (label: string, count: number) => {
    const pct =
      stats.total > 0
        ? Math.round((count / Math.max(stats.total, 1)) * 100)
        : 0;

    return (
      <View style={styles.summaryRow}>
        <Text style={styles.summaryLabel}>{label}</Text>
        <View style={styles.summaryBar}>
          <View
            style={[
              styles.summaryBarFill,
              count ? styles.summaryBarFillVisible : null,
              { width: `${pct}%` },
            ]}
          />
        </View>
        <Text style={styles.summaryValue}>
          {count} ({pct}%)
        </Text>
      </View>
    );
  };

  const renderRatingStars = (value: number, size: number = 20) => {
    const clamped = Math.max(0, Math.min(5, value));
    const percent = (clamped / 5) * 100;
    const starWidth = size * 5; // 5 ô sao, không khoảng trống
    const starHeight = size + 4; // thêm 2px đệm để không cắt đầu/đáy

    return (
      <View
        style={[styles.starWrapper, { width: starWidth, height: starHeight }]}
      >
        <View style={styles.starBaseRow}>
          {Array.from({ length: 5 }).map((_, index) => (
            <View
              key={index}
              style={[styles.starCell, { width: size, height: starHeight }]}
            >
              <Text
                style={[
                  styles.starIcon,
                  styles.starIconDim,
                  { fontSize: size, lineHeight: starHeight },
                ]}
              >
                ★
              </Text>
            </View>
          ))}
        </View>
        <View style={[styles.starFillRow, { width: `${percent}%` }]}>
          {Array.from({ length: 5 }).map((_, index) => (
            <View
              key={index}
              style={[styles.starCell, { width: size, height: starHeight }]}
            >
              <Text
                style={[
                  styles.starIcon,
                  { fontSize: size, lineHeight: starHeight },
                ]}
              >
                ★
              </Text>
            </View>
          ))}
        </View>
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
            <Text style={styles.summaryScore}>{stats.avg.toFixed(1)}</Text>
            {renderRatingStars(stats.avg || 0, 18)}
            <Text style={styles.summaryCount}>{stats.total} đánh giá</Text>
          </View>
          <View style={styles.summaryRight}>
            {renderStatRow('>4★', stats.countHigh)}
            {renderStatRow('3-4★', stats.countMid)}
            {renderStatRow('<3★', stats.countLow)}
          </View>
        </View>

        {/* LIST REVIEWS */}
        <Text style={styles.sectionTitle}>Tất cả đánh giá</Text>
        {reviews.map(review => {
          const progressPercent =
            review.mediaUrl && playingReviewId === review.id && playbackDuration
              ? Math.min(
                  100,
                  (playbackPosition / Math.max(playbackDuration, 1)) * 100,
                )
              : 0;

          return (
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
                  {review.content ? (
                    <Text style={styles.reviewContent}>{review.content}</Text>
                  ) : null}
                  {review.mediaUrl ? (
                    <TouchableOpacity
                      style={[
                        styles.audioPreview,
                        playingReviewId === review.id && isPlaying
                          ? styles.audioPreviewActive
                          : null,
                      ]}
                      onPress={() => handleTogglePlayAudio(review)}
                    >
                      <Text style={styles.audioPreviewText}>
                        {playingReviewId === review.id && isPlaying
                          ? 'Dừng audio'
                          : 'Nghe audio'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                  {review.mediaUrl && playingReviewId === review.id ? (
                    <View style={styles.audioProgressWrapper}>
                      <View style={styles.audioProgressBar}>
                        <View
                          style={[
                            styles.audioProgressFill,
                            { width: `${progressPercent}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles.audioTimeText}>
                        {formatTime(playbackPosition)} /{' '}
                        {formatTime(playbackDuration)}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
              {user?.uid === review.userId ? (
                <View style={styles.reviewActionsRow}>
                  {editingReviewId === review.id ? (
                    <Text style={styles.editingBadge}>Đang sửa</Text>
                  ) : null}
                  <TouchableOpacity
                    style={styles.menuTrigger}
                    onPress={() =>
                      setOpenMenuReviewId(prev =>
                        prev === review.id ? null : review.id,
                      )
                    }
                  >
                    <Text style={styles.menuTriggerText}>⋯</Text>
                  </TouchableOpacity>
                  {openMenuReviewId === review.id ? (
                    <View style={styles.menuBox}>
                      <TouchableOpacity
                        style={styles.menuItem}
                        onPress={() => handleEdit(review)}
                      >
                        <Text style={styles.menuItemText}>Sửa</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.menuItem, styles.menuItemDanger]}
                        onPress={() => handleDelete(review)}
                      >
                        <Text
                          style={[
                            styles.menuItemText,
                            styles.menuItemDangerText,
                          ]}
                        >
                          Xoá
                        </Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              ) : null}
            </View>
          );
        })}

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
              onPress={handlePickAudio}
            >
              <Text style={styles.mediaButtonText}>Audio</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.mediaButton,
                isRecording && { backgroundColor: theme.colors.danger },
              ]}
              onPress={
                isRecording ? handleStopRecordAudio : handleStartRecordAudio
              }
            >
              <Text style={styles.mediaButtonText}>
                {isRecording ? `Dừng (${recordTime})` : 'Ghi âm'}
              </Text>
            </TouchableOpacity>
          </View>

          {selectedAudioFile ? (
            <View style={styles.audioPreviewRow}>
              <Text style={styles.audioPreviewText}>
                Đã chọn audio: {selectedAudioFile.name}
              </Text>
              <TouchableOpacity
                style={styles.audioRemoveBtn}
                onPress={() => {
                  setSelectedAudioFile(null);
                  setMediaUrl('');
                }}
              >
                <Text style={styles.audioRemoveText}>Bỏ chọn</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleSubmitReview}
            disabled={submitting || transcribing}
          >
            <Text style={styles.submitText}>
              {submitting
                ? 'Đang gửi...'
                : transcribing
                ? 'Đang chuyển giọng nói thành văn bản...'
                : editingReviewId
                ? 'Sửa đánh giá'
                : 'Gửi đánh giá'}
            </Text>
          </TouchableOpacity>
          {editingReviewId ? (
            <TouchableOpacity
              style={styles.cancelEditBtn}
              onPress={() => {
                setEditingReviewId(null);
                setContent('');
                setMediaUrl('');
              }}
              disabled={submitting}
            >
              <Text style={styles.cancelEditText}>Huỷ chỉnh sửa</Text>
            </TouchableOpacity>
          ) : null}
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
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  summaryLeft: {
    width: 96,
    alignItems: 'flex-start',
  },
  summaryScore: {
    fontSize: 30,
    fontWeight: '800',
    color: theme.colors.primary,
  },
  summaryCount: {
    marginTop: 6,
    fontSize: 11,
    color: theme.colors.textMuted,
  },
  summaryRight: {
    flex: 1,
    justifyContent: 'center',
    rowGap: 10,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
  },
  summaryLabel: {
    width: 36,
    fontSize: 12,
    color: theme.colors.text,
    fontWeight: '600',
  },
  summaryBar: {
    flex: 1,
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.borderSoft,
    overflow: 'hidden',
    position: 'relative',
  },
  summaryBarFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 999,
    position: 'absolute',
    left: 0,
    top: 0,
  },
  summaryBarFillVisible: {
    minWidth: 6,
  },
  summaryValue: {
    width: 64,
    textAlign: 'right',
    fontSize: 11,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  starWrapper: {
    justifyContent: 'center',
    position: 'relative',
  },
  starCell: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  starBaseRow: {
    flexDirection: 'row',
    position: 'absolute',
    top: 0,
    left: 0,
  },
  starFillRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  starIcon: {
    color: theme.colors.primary,
    marginRight: 0,
  },
  starIconDim: {
    opacity: 0.2,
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
  reviewActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: 8,
    marginTop: 8,
  },
  audioPreviewRow: {
    marginTop: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: 10,
    backgroundColor: theme.colors.borderSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  audioPreview: {
    marginTop: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: theme.colors.borderSoft,
    alignSelf: 'flex-start',
  },
  audioPreviewActive: {
    backgroundColor: theme.colors.primary + '22',
  },
  audioPreviewText: {
    color: theme.colors.primary,
    fontWeight: '600',
  },
  audioProgressWrapper: {
    marginTop: 6,
    width: '100%',
    gap: 4,
  },
  audioProgressBar: {
    height: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.borderSoft,
    overflow: 'hidden',
  },
  audioProgressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
  },
  audioTimeText: {
    fontSize: 11,
    color: theme.colors.textMuted,
    fontWeight: '600',
  },
  audioRemoveBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
  },
  audioRemoveText: {
    color: theme.colors.text,
    fontWeight: '600',
  },
  menuTrigger: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
  },
  menuTriggerText: {
    fontSize: 18,
    color: theme.colors.text,
    lineHeight: 18,
  },
  menuBox: {
    position: 'absolute',
    top: 38,
    right: 0,
    backgroundColor: theme.colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    ...theme.shadow.soft,
    minWidth: 120,
    zIndex: 2,
  },
  menuItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  menuItemText: {
    fontSize: 13,
    color: theme.colors.text,
    fontWeight: '600',
  },
  menuItemDanger: {
    backgroundColor: '#fff5f5',
  },
  menuItemDangerText: {
    color: theme.colors.danger,
  },
  editingBadge: {
    fontSize: 11,
    color: theme.colors.primary,
    fontWeight: '700',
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
  mediaButtonRecording: {
    backgroundColor: '#ffe5e5',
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
  cancelEditBtn: {
    marginTop: theme.spacing.sm,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: theme.colors.borderSoft,
    alignItems: 'center',
  },
  cancelEditText: {
    color: theme.colors.text,
    fontWeight: '600',
    fontSize: 13,
  },
});
