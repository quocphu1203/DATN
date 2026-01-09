import React, { useState, useLayoutEffect, useMemo } from 'react';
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
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../types/rootStackParamList';
import { useTheme, makeThemedStyles } from '../theme';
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
import ReviewCard from '../components/ReviewCard';

type ProductReviewsRouteProp = RouteProp<RootStackParamList, 'ProductReviews'>;

interface ProductReviewsScreenProps {
  route: ProductReviewsRouteProp;
  navigation: any;
}

const ProductReviewsScreen: React.FC<ProductReviewsScreenProps> = ({
  route,
  navigation,
}) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { product } = route.params;
  const { user } = useAuth();

  // Hide bottom tab bar when this screen is focused
  useLayoutEffect(() => {
    const parent = navigation.getParent();
    if (parent) {
      parent.setOptions({
        tabBarStyle: { display: 'none' },
      });
    }
    return () => {
      if (parent) {
        parent.setOptions({
          tabBarStyle: {
            backgroundColor: theme.colors.surface,
            borderTopWidth: 1,
            borderTopColor: theme.colors.borderSoft,
            paddingTop: 8,
            paddingBottom: 8,
            height: 60,
          },
        });
      }
    };
  }, [navigation, theme]);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [content, setContent] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState('00:00');
  const [transcribing, setTranscribing] = useState(false);
  const [selectedAudioFile, setSelectedAudioFile] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [selectedVideoFile, setSelectedVideoFile] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [playingReviewId, setPlayingReviewId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackPosition, setPlaybackPosition] = useState(0);
  const [playbackDuration, setPlaybackDuration] = useState(0);

  type RatingFilter = 'all' | 5 | 4 | 3 | 2 | 1;
  type SentimentFilter = 'all' | 'positive' | 'neutral' | 'negative';
  type SortMode = 'newest' | 'oldest' | 'highest' | 'lowest';

  const [ratingFilter, setRatingFilter] = useState<RatingFilter>('all');
  const [sentimentFilter, setSentimentFilter] =
    useState<SentimentFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');

  const stats = useMemo(() => {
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

  const normalizeTranscriptionForSentiment = (
    text: string,
    maxLength: number = 1000,
  ) => {
    if (!text) {
      return '';
    }
    const cleaned = text.replace(/\s+/g, ' ').trim();
    return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
  };

  const filteredAndSortedReviews = useMemo(() => {
    let list = [...reviews];

    if (ratingFilter !== 'all') {
      list = list.filter(r => Math.round(r.rating || 0) === ratingFilter);
    }

    if (sentimentFilter !== 'all') {
      list = list.filter(r => (r.sentiment || 'neutral') === sentimentFilter);
    }

    list.sort((a, b) => {
      if (sortMode === 'newest') {
        return Number(b.createdAt ?? 0) - Number(a.createdAt ?? 0);
      }
      if (sortMode === 'oldest') {
        return Number(a.createdAt ?? 0) - Number(b.createdAt ?? 0);
      }
      if (sortMode === 'highest') {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortMode === 'lowest') {
        return (a.rating || 0) - (b.rating || 0);
      }
      return 0;
    });

    return list;
  }, [reviews, ratingFilter, sentimentFilter, sortMode]);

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
      let audioUploadPromise: Promise<string> | undefined;
      let videoUploadPromise: Promise<string> | undefined;
      let audioUploadedUrl: string | undefined;
      let videoUploadedUrl: string | undefined;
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
      let videoPredict:
        | {
            sentiment?: Review['sentiment'];
            sentimentScore?: number;
          }
        | undefined;
      const transcriptionWarnings: string[] = [];

      // Nếu có audio đã chọn, transcribe trước rồi mới upload + predict
      if (selectedAudioFile) {
        const transcribeResult = await uploadAudioForTranscribe(
          selectedAudioFile,
        ).catch(err => {
          // Nếu transcription thất bại, vẫn cho phép submit review
          console.warn('Audio transcription failed:', err);
          return {
            transcription: '',
            error: 'transcription_failed',
            message: 'Không thể chuyển đổi audio thành văn bản',
          };
        });

        transcribedText = transcribeResult.transcription || '';

        // Chỉ predict sentiment nếu có transcription thành công
        if (transcribeResult.transcription && !transcribeResult.error) {
          try {
            const sent = await predictSentimentFromText(
              normalizeTranscriptionForSentiment(
                transcribedText || userContent,
              ),
            );
            audioPredict = {
              sentiment: sent.sentiment,
              sentimentScore: sent.sentimentScore,
            };
          } catch (predictError) {
            console.warn(
              'Sentiment prediction failed for audio:',
              predictError,
            );
            // Tiếp tục với các nguồn khác (text)
          }
        } else if (transcribeResult.error) {
          // Lưu cảnh báo để hiển thị sau
          const warningMsg =
            transcribeResult.message ||
            'Không thể chuyển đổi audio thành văn bản';
          transcriptionWarnings.push(warningMsg);
          console.log(`Audio transcription info: ${warningMsg}`);
        }

        // Upload media lên storage song song với quá trình xử lý video/text khác
        audioUploadPromise = uploadReviewMedia({
          uri: selectedAudioFile.uri,
          name: selectedAudioFile.name,
          mimeType: selectedAudioFile.type,
          productId: product.id,
          userId: user?.uid,
        });
      }

      // Nếu có video, transcribe trước rồi mới upload + predict (xử lý như audio)
      if (selectedVideoFile) {
        const videoTranscribe = await uploadAudioForTranscribe(
          selectedVideoFile,
        ).catch(err => {
          // Nếu transcription thất bại, vẫn cho phép submit review
          console.warn('Video transcription failed:', err);
          return {
            transcription: '',
            error: 'transcription_failed',
            message: 'Không thể chuyển đổi video thành văn bản',
          };
        });

        // Chỉ predict sentiment nếu có transcription thành công
        if (videoTranscribe?.transcription && !videoTranscribe.error) {
          try {
            const sent = await predictSentimentFromText(
              normalizeTranscriptionForSentiment(
                videoTranscribe.transcription || userContent,
              ),
            );
            videoPredict = {
              sentiment: sent.sentiment,
              sentimentScore: sent.sentimentScore,
            };
          } catch (predictError) {
            console.warn(
              'Sentiment prediction failed for video:',
              predictError,
            );
            // Tiếp tục với các nguồn khác (audio, text)
          }
        } else if (videoTranscribe?.error) {
          // Lưu cảnh báo để hiển thị sau
          const errorMessage =
            videoTranscribe.message ||
            'Không thể chuyển đổi video thành văn bản';
          transcriptionWarnings.push(errorMessage);
          console.log(`Video transcription info: ${errorMessage}`);
          // Review vẫn có thể được submit với video mà không có transcription
        }

        // Upload video lên storage song song với các bước khác
        videoUploadPromise = uploadReviewMedia({
          uri: selectedVideoFile.uri,
          name: selectedVideoFile.name,
          mimeType: selectedVideoFile.type,
          productId: product.id,
          userId: user?.uid,
        });
      }

      // Nếu người dùng nhập text, predict riêng text đó
      if (userContent) {
        const sent = await predictSentimentFromText(userContent);
        textPredict = {
          sentiment: sent.sentiment,
          sentimentScore: sent.sentimentScore,
        };
      }

      // Gộp score (nếu nhiều nguồn có predict: audio, video, text)
      const scores = [
        audioPredict?.sentimentScore,
        videoPredict?.sentimentScore,
        textPredict?.sentimentScore,
      ].filter(s => typeof s === 'number') as number[];

      const combinedScore =
        scores.length === 0
          ? undefined
          : scores.reduce((a, b) => a + b, 0) / scores.length;

      // Kiểm tra xem có dữ liệu để đánh giá sentiment không
      const hasSentimentData =
        typeof combinedScore === 'number' ||
        videoPredict?.sentimentScore !== undefined ||
        audioPredict?.sentimentScore !== undefined ||
        textPredict?.sentimentScore !== undefined;

      const sentimentData =
        typeof combinedScore === 'number'
          ? {
              sentimentScore: combinedScore,
              sentiment: deriveSentimentFromScore(combinedScore),
            }
          : videoPredict || audioPredict || textPredict || {};

      // Chỉ lưu content do người dùng nhập; nếu không nhập để rỗng
      const finalContent = userContent ? content : '';

      // Nếu transcription thất bại và không có text, yêu cầu user nhập text
      // để hệ thống có thể đánh giá sentiment
      // Nếu transcription thất bại (có cảnh báo) và không có text,
      // yêu cầu user nhập text để có dữ liệu phân tích
      if (
        !hasSentimentData &&
        !finalContent &&
        (selectedVideoFile || selectedAudioFile) &&
        transcriptionWarnings.length > 0
      ) {
        Alert.alert(
          'Cần thông tin đánh giá',
          'Không thể chuyển đổi video/audio thành văn bản để đánh giá tự động. Vui lòng nhập nội dung đánh giá bằng văn bản để hệ thống có thể phân tích và đánh giá.',
          [{ text: 'Đồng ý' }],
        );
        setSubmitting(false);
        setTranscribing(false);
        return;
      }

      // Nếu không có sentiment data nhưng có text, sẽ được phân tích trong addReview
      // Nếu không có cả sentiment data và text, sử dụng sentiment mặc định (neutral)
      // để đảm bảo review vẫn có rating hợp lý (trường hợp này hiếm khi xảy ra)
      const finalSentimentData = hasSentimentData
        ? sentimentData
        : finalContent
        ? {} // Để addReview tự động phân tích từ content
        : {
            sentiment: 'neutral' as const,
            sentimentScore: 0.5, // Neutral score = 2.5 sao
          };

      // Chờ upload media (audio/video) nếu có, sau khi đã tính toán sentiment
      if (audioUploadPromise) {
        audioUploadedUrl = await audioUploadPromise;
      }
      if (videoUploadPromise) {
        videoUploadedUrl = await videoUploadPromise;
      }

      // Ưu tiên video nếu có, sau đó mới tới audio, cuối cùng là mediaUrl có sẵn
      finalMediaUrl = videoUploadedUrl || audioUploadedUrl || finalMediaUrl;

      if (editingReviewId) {
        await updateReview(product.id, editingReviewId, {
          content: finalContent,
          mediaUrl: finalMediaUrl,
          ...finalSentimentData,
        });
      } else {
        await addReview(product.id, {
          productId: product.id, // có cũng được, sẽ bị override
          userId: user.uid,
          userName: user.displayName ?? 'Ẩn danh',
          rating: 5, // Rating mặc định, sẽ được override bởi sentimentScore nếu có
          content: finalContent,
          mediaUrl: finalMediaUrl,
          ...finalSentimentData,
        });
      }

      setContent('');
      setMediaUrl('');
      setSelectedAudioFile(null);
      setSelectedVideoFile(null);
      setEditingReviewId(null);

      // Hiển thị thông báo thành công và cảnh báo (nếu có)
      const successMessage = editingReviewId
        ? 'Cập nhật đánh giá thành công.'
        : 'Đánh giá thành công.';

      if (transcriptionWarnings.length > 0) {
        const warningText = transcriptionWarnings.join('\n');
        Alert.alert(
          'Thành công',
          `${successMessage}\n\nLưu ý: ${warningText}`,
          [{ text: 'Đồng ý', onPress: () => navigation.goBack() }],
        );
      } else {
        Platform.OS === 'android'
          ? ToastAndroid.show(
              editingReviewId ? 'Cập nhật thành công' : 'Đánh giá thành công',
              ToastAndroid.SHORT,
            )
          : Alert.alert('Thành công', successMessage, [
              { text: 'Đồng ý', onPress: () => navigation.goBack() },
            ]);
        // Nếu không có cảnh báo, đợi một chút rồi quay lại
        if (Platform.OS === 'android') {
          setTimeout(() => navigation.goBack(), 1000);
        }
      }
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
  };

  const handleDelete = (review: Review) => {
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

  const handleMediaPress = async (review: Review) => {
    if (!review.mediaUrl) return;

    const urlWithoutParams = review.mediaUrl.split('?')[0].toLowerCase();
    const videoExtensions = ['.mp4', '.mov', '.webm', '.avi', '.mkv'];
    const audioExtensions = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];

    const isVideo = videoExtensions.some(ext => urlWithoutParams.endsWith(ext));
    const isAudio = audioExtensions.some(ext => urlWithoutParams.endsWith(ext));

    if (isVideo) {
      try {
        const supported = await Linking.canOpenURL(review.mediaUrl);
        if (supported) {
          await Linking.openURL(review.mediaUrl);
        } else {
          Alert.alert(
            'Không thể mở video',
            'Thiết bị của bạn không hỗ trợ mở đường dẫn video này.',
          );
        }
      } catch (e) {
        console.error(e);
        Alert.alert('Lỗi', 'Không thể mở video.');
      }
      return;
    }

    if (isAudio) {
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
      setSelectedVideoFile({
        uri: asset.uri,
        name: asset.fileName || 'review-video.mp4',
        type: asset.type || 'video/mp4',
      });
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
      setSelectedVideoFile({
        uri: asset.uri,
        name: asset.fileName || 'review-video.mp4',
        type: asset.type || 'video/mp4',
      });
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

        {/* FILTERS */}
        <View style={styles.reviewFilterRow}>
          {(['all', 5, 4, 3, 2, 1] as RatingFilter[]).map(value => (
            <TouchableOpacity
              key={value}
              style={[
                styles.reviewFilterChip,
                ratingFilter === value && styles.reviewFilterChipActive,
              ]}
              onPress={() =>
                setRatingFilter(prev => (prev === value ? 'all' : value))
              }
            >
              <Text
                style={[
                  styles.reviewFilterChipText,
                  ratingFilter === value && styles.reviewFilterChipTextActive,
                ]}
              >
                {value === 'all' ? 'Tất cả' : `${value}★`}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.reviewFilterRow}>
          {(
            ['all', 'positive', 'neutral', 'negative'] as SentimentFilter[]
          ).map(value => (
            <TouchableOpacity
              key={value}
              style={[
                styles.reviewFilterChipSmall,
                sentimentFilter === value && styles.reviewFilterChipActive,
              ]}
              onPress={() => setSentimentFilter(value)}
            >
              <Text
                style={[
                  styles.reviewFilterChipText,
                  sentimentFilter === value &&
                    styles.reviewFilterChipTextActive,
                ]}
              >
                {value === 'all'
                  ? 'Mọi cảm xúc'
                  : value === 'positive'
                  ? 'Tích cực'
                  : value === 'neutral'
                  ? 'Trung tính'
                  : 'Tiêu cực'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.reviewSortRow}>
          {(['newest', 'oldest', 'highest', 'lowest'] as SortMode[]).map(
            value => (
              <TouchableOpacity
                key={value}
                style={[
                  styles.reviewSortBtn,
                  sortMode === value && styles.reviewSortBtnActive,
                ]}
                onPress={() => setSortMode(value)}
              >
                <Text
                  style={[
                    styles.reviewSortBtnText,
                    sortMode === value && styles.reviewSortBtnTextActive,
                  ]}
                >
                  {value === 'newest'
                    ? 'Mới nhất'
                    : value === 'oldest'
                    ? 'Cũ nhất'
                    : value === 'highest'
                    ? 'Điểm cao'
                    : 'Điểm thấp'}
                </Text>
              </TouchableOpacity>
            ),
          )}
        </View>

        {filteredAndSortedReviews.map(review => {
          const isCurrentReviewPlaying =
            playingReviewId === review.id && isPlaying;
          const currentPlaybackPosition = isCurrentReviewPlaying
            ? playbackPosition / 1000
            : 0; // Convert ms to seconds
          const currentPlaybackDuration = playbackDuration
            ? playbackDuration / 1000
            : 0; // Convert ms to seconds

          return (
            <View key={review.id}>
              {editingReviewId === review.id ? (
                <View style={styles.editingBadgeContainer}>
                  <Text style={styles.editingBadge}>Đang sửa đánh giá này</Text>
                </View>
              ) : null}
              <ReviewCard
                review={review}
                currentUserId={user?.uid}
                showActions={true}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onMediaPress={handleMediaPress}
                isPlaying={isCurrentReviewPlaying}
                playbackPosition={currentPlaybackPosition}
                playbackDuration={currentPlaybackDuration}
                variant="detailed"
                renderRatingStars={renderRatingStars}
              />
            </View>
          );
        })}

        {/* WRITE REVIEW */}
        {user ? (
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

            {selectedVideoFile ? (
              <View style={styles.audioPreviewRow}>
                <View style={styles.mediaInfoContainer}>
                  <Text style={styles.audioPreviewText}>
                    📹 Đã chọn video: {selectedVideoFile.name}
                  </Text>
                  {transcribing && (
                    <View style={styles.transcribingIndicator}>
                      <ActivityIndicator
                        size="small"
                        color={theme.colors.primary}
                      />
                      <Text style={styles.transcribingText}>
                        Đang xử lý video...
                      </Text>
                    </View>
                  )}
                </View>
                <TouchableOpacity
                  style={styles.audioRemoveBtn}
                  onPress={() => {
                    setSelectedVideoFile(null);
                    setMediaUrl('');
                  }}
                  disabled={transcribing || submitting}
                >
                  <Text style={styles.audioRemoveText}>Bỏ chọn</Text>
                </TouchableOpacity>
              </View>
            ) : null}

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
        ) : (
          <View style={styles.writeSection}>
            <Text style={styles.sectionTitle}>Viết đánh giá của bạn</Text>
            <View style={styles.loginPromptContainer}>
              <Text style={styles.loginPromptText}>
                Vui lòng đăng nhập để viết đánh giá
              </Text>
              <TouchableOpacity
                style={styles.loginButton}
                onPress={() => {
                  const parent = navigation.getParent();
                  if (parent) {
                    parent.navigate('Login');
                  } else {
                    navigation.navigate('Login');
                  }
                }}
              >
                <Text style={styles.loginButtonText}>Đăng nhập</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProductReviewsScreen;
const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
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
    mediaInfoContainer: {
      flex: 1,
      marginRight: 8,
    },
    transcribingIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
      gap: 6,
    },
    transcribingText: {
      fontSize: 11,
      color: theme.colors.textMuted,
      fontStyle: 'italic',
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
    editingBadgeContainer: {
      backgroundColor: theme.colors.primarySoft,
      padding: theme.spacing.sm,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.sm,
      borderWidth: 1,
      borderColor: theme.colors.primary,
    },
    editingBadge: {
      fontSize: 11,
      color: theme.colors.primary,
      fontWeight: '700',
      textAlign: 'center',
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
    reviewFilterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: theme.spacing.sm,
    },
    reviewFilterChip: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    reviewFilterChipSmall: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    reviewFilterChipActive: {
      backgroundColor: theme.colors.primarySoft,
      borderColor: theme.colors.primary,
    },
    reviewFilterChipText: {
      fontSize: 12,
      color: theme.colors.text,
    },
    reviewFilterChipTextActive: {
      color: theme.colors.primary,
      fontWeight: '600',
    },
    reviewSortRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
      marginBottom: theme.spacing.md,
    },
    reviewSortBtn: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      backgroundColor: theme.colors.surface,
    },
    reviewSortBtnActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    loginPromptContainer: {
      marginTop: theme.spacing.md,
      padding: theme.spacing.lg,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      alignItems: 'center',
    },
    loginPromptText: {
      fontSize: 14,
      color: theme.colors.textMuted,
      marginBottom: theme.spacing.md,
      textAlign: 'center',
    },
    loginButton: {
      backgroundColor: theme.colors.primary,
      paddingVertical: 12,
      paddingHorizontal: 24,
      borderRadius: theme.radius.lg,
    },
    loginButtonText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: 14,
    },
    reviewSortBtnText: {
      fontSize: 12,
      color: theme.colors.text,
    },
    reviewSortBtnTextActive: {
      color: '#fff',
      fontWeight: '600',
    },
  }),
);
