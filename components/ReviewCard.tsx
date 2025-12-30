import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { Review } from '../types/review';
import { useTheme, Theme } from '../theme';

interface ReviewCardProps {
  review: Review;
  currentUserId?: string | null;
  showActions?: boolean;
  onEdit?: (review: Review) => void;
  onDelete?: (review: Review) => void;
  onMediaPress?: (review: Review) => void;
  isPlaying?: boolean;
  playbackPosition?: number;
  playbackDuration?: number;
  variant?: 'simple' | 'detailed';
  renderRatingStars?: (rating: number, size: number) => React.ReactNode;
}

const ReviewCard: React.FC<ReviewCardProps> = ({
  review,
  currentUserId,
  showActions = false,
  onEdit,
  onDelete,
  onMediaPress,
  isPlaying = false,
  playbackPosition = 0,
  playbackDuration = 0,
  variant = 'simple',
  renderRatingStars,
}) => {
  const { theme } = useTheme();
  const [openMenu, setOpenMenu] = useState(false);
  const isOwner = currentUserId === review.userId;

  // Kiểm tra media type (loại bỏ query params nếu có)
  const getMediaType = () => {
    if (!review.mediaUrl) return null;
    const urlWithoutParams = review.mediaUrl.split('?')[0].toLowerCase();

    const videoExtensions = ['.mp4', '.mov', '.webm', '.avi', '.mkv'];
    const audioExtensions = ['.mp3', '.wav', '.aac', '.m4a', '.ogg', '.flac'];

    if (videoExtensions.some(ext => urlWithoutParams.endsWith(ext))) {
      return 'video';
    }
    if (audioExtensions.some(ext => urlWithoutParams.endsWith(ext))) {
      return 'audio';
    }
    return null;
  };

  const mediaType = getMediaType();
  const isVideo = mediaType === 'video';
  const isAudio = mediaType === 'audio';

  const handleDelete = () => {
    Alert.alert('Xóa đánh giá', 'Bạn có chắc chắn muốn xóa đánh giá này?', [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => onDelete?.(review),
      },
    ]);
  };

  const progressPercent =
    review.mediaUrl && playbackDuration
      ? Math.min(100, (playbackPosition / Math.max(playbackDuration, 1)) * 100)
      : 0;

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles(theme).reviewCard}>
      <View style={styles(theme).reviewHeader}>
        <View style={styles(theme).avatar}>
          <Text style={styles(theme).avatarText}>
            {review.userName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles(theme).reviewInfo}>
          <View style={styles(theme).reviewNameRow}>
            <Text style={styles(theme).reviewerName}>{review.userName}</Text>
            {variant === 'detailed' && renderRatingStars ? (
              <View style={styles(theme).reviewRatingRow}>
                {renderRatingStars(review.rating, 14)}
                <Text style={styles(theme).reviewRatingText}>
                  {review.rating.toFixed(1)}
                </Text>
              </View>
            ) : (
              <Text style={styles(theme).reviewRatingText}>
                ★ {review.rating}
              </Text>
            )}
          </View>
          {review.content ? (
            <Text style={styles(theme).reviewContent}>{review.content}</Text>
          ) : null}

          {/* Media Display - Simple variant */}
          {review.mediaUrl && variant === 'simple' && (
            <View style={styles(theme).mediaContainer}>
              {isVideo && (
                <View style={styles(theme).videoPreview}>
                  <View style={styles(theme).playButtonCircle}>
                    <Text style={styles(theme).playIcon}>▶</Text>
                  </View>
                  <View style={styles(theme).mediaTextWrapper}>
                    <Text style={styles(theme).mediaTitle}>
                      Video review của {review.userName}
                    </Text>
                    <Text style={styles(theme).mediaUrlText} numberOfLines={1}>
                      {review.mediaUrl.split('?')[0]}
                    </Text>
                  </View>
                </View>
              )}

              {isAudio && (
                <View style={styles(theme).audioPreview}>
                  <View style={styles(theme).audioIconCircle}>
                    <Text style={styles(theme).playIcon}>♪</Text>
                  </View>
                  <View style={styles(theme).mediaTextWrapper}>
                    <Text style={styles(theme).mediaTitle}>
                      Audio review của {review.userName}
                    </Text>
                    <View style={styles(theme).audioBarWrapper}>
                      <View style={styles(theme).audioBarFilled} />
                      <View style={styles(theme).audioBarEmpty} />
                    </View>
                    <Text style={styles(theme).mediaUrlText} numberOfLines={1}>
                      {review.mediaUrl.split('?')[0]}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Media Player (detailed variant) */}
          {review.mediaUrl && variant === 'detailed' && (
            <>
              {isVideo ? (
                <View style={styles(theme).videoPreview}>
                  <View style={styles(theme).playButtonCircle}>
                    <Text style={styles(theme).playIcon}>▶</Text>
                  </View>
                  <View style={styles(theme).mediaTextWrapper}>
                    <Text style={styles(theme).mediaTitle}>
                      Video review của {review.userName}
                    </Text>
                    <Text style={styles(theme).mediaUrlText} numberOfLines={1}>
                      {review.mediaUrl.split('?')[0]}
                    </Text>
                  </View>
                </View>
              ) : isAudio ? (
                <>
                  <TouchableOpacity
                    style={[
                      styles(theme).audioPreviewButton,
                      isPlaying && styles(theme).audioPreviewActive,
                    ]}
                    onPress={() => onMediaPress?.(review)}
                  >
                    <Text style={styles(theme).audioPreviewText}>
                      {isPlaying ? 'Dừng audio' : 'Nghe audio'}
                    </Text>
                  </TouchableOpacity>
                  {isPlaying && (
                    <View style={styles(theme).audioProgressWrapper}>
                      <View style={styles(theme).audioProgressBar}>
                        <View
                          style={[
                            styles(theme).audioProgressFill,
                            { width: `${progressPercent}%` },
                          ]}
                        />
                      </View>
                      <Text style={styles(theme).audioTimeText}>
                        {formatTime(playbackPosition)} /{' '}
                        {formatTime(playbackDuration)}
                      </Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles(theme).mediaPreview}>
                  <Text style={styles(theme).mediaUrlText} numberOfLines={1}>
                    {review.mediaUrl.split('?')[0]}
                  </Text>
                </View>
              )}
            </>
          )}
        </View>
      </View>

      {/* Actions Menu (only for owner) */}
      {showActions && isOwner && (
        <View style={styles(theme).reviewActionsRow}>
          <TouchableOpacity
            style={styles(theme).menuTrigger}
            onPress={() => setOpenMenu(!openMenu)}
          >
            <Text style={styles(theme).menuTriggerText}>⋯</Text>
          </TouchableOpacity>
          {openMenu ? (
            <View style={styles(theme).menuBox}>
              {onEdit && (
                <TouchableOpacity
                  style={styles(theme).menuItem}
                  onPress={() => {
                    onEdit(review);
                    setOpenMenu(false);
                  }}
                >
                  <Text style={styles(theme).menuItemText}>Sửa</Text>
                </TouchableOpacity>
              )}
              {onDelete && (
                <TouchableOpacity
                  style={[styles(theme).menuItem, styles(theme).menuItemDanger]}
                  onPress={() => {
                    handleDelete();
                    setOpenMenu(false);
                  }}
                >
                  <Text
                    style={[
                      styles(theme).menuItemText,
                      styles(theme).menuItemDangerText,
                    ]}
                  >
                    Xóa
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}
        </View>
      )}
    </View>
  );
};

export default ReviewCard;

const styles = (theme: Theme) =>
  StyleSheet.create({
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
      gap: 4,
    },
    reviewRatingText: {
      fontSize: 13,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    reviewContent: {
      fontSize: 13,
      color: theme.colors.textMuted,
      lineHeight: 20,
      marginBottom: 8,
    },
    mediaContainer: {
      marginTop: 10,
      rowGap: 8,
    },
    videoPreview: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#000',
      borderRadius: theme.radius.md,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    playButtonCircle: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.12)',
      justifyContent: 'center',
      alignItems: 'center',
      marginHorizontal: 10,
    },
    playIcon: {
      color: '#fff',
      fontSize: 16,
    },
    mediaTextWrapper: {
      flex: 1,
      paddingVertical: 10,
      paddingRight: 10,
    },
    mediaTitle: {
      fontSize: 13,
      fontWeight: '600',
      color: '#fff',
      marginBottom: 2,
    },
    mediaUrlText: {
      fontSize: 11,
      color: theme.colors.textMuted,
    },
    audioPreview: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    audioIconCircle: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: theme.colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 10,
    },
    audioBarWrapper: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 4,
    },
    audioBarFilled: {
      flex: 2,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.primary,
      marginRight: 4,
    },
    audioBarEmpty: {
      flex: 1,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.borderSoft,
    },
    audioPreviewButton: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      padding: 10,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      marginTop: 8,
      alignItems: 'center',
    },
    audioPreviewActive: {
      backgroundColor: theme.colors.primarySoft,
      borderColor: theme.colors.primary,
    },
    audioPreviewText: {
      color: theme.colors.text,
      fontSize: 13,
      fontWeight: '600',
    },
    audioProgressWrapper: {
      marginTop: 8,
    },
    audioProgressBar: {
      height: 4,
      backgroundColor: theme.colors.borderSoft,
      borderRadius: 2,
      overflow: 'hidden',
      marginBottom: 4,
    },
    audioProgressFill: {
      height: '100%',
      backgroundColor: theme.colors.primary,
    },
    audioTimeText: {
      fontSize: 11,
      color: theme.colors.textMuted,
      textAlign: 'right',
    },
    mediaPreview: {
      marginTop: 8,
      padding: 8,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    reviewActionsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: theme.spacing.sm,
      justifyContent: 'flex-end',
    },
    menuTrigger: {
      padding: 4,
    },
    menuTriggerText: {
      fontSize: 20,
      color: theme.colors.textMuted,
    },
    menuBox: {
      position: 'absolute',
      right: 0,
      top: 30,
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      minWidth: 100,
      zIndex: 10,
      ...theme.shadow.soft,
    },
    menuItem: {
      paddingVertical: 10,
      paddingHorizontal: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    menuItemDanger: {
      borderBottomWidth: 0,
    },
    menuItemText: {
      fontSize: 14,
      color: theme.colors.text,
    },
    menuItemDangerText: {
      color: theme.colors.danger || '#ff4444',
    },
    mediaPreviewText: {
      fontSize: 11,
      color: theme.colors.accent,
    },
  });
