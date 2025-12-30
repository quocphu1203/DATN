import React, { useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme, makeThemedStyles } from '../theme';
import { useProductStatistics } from '../hooks/useProductStatistics';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { PieChart, LineChart } from 'react-native-gifted-charts';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const StatisticsScreen: React.FC<any> = ({ navigation }) => {
  const { theme } = useTheme();
  const styles = useStyles();
  const { user } = useAuth();
  const { statistics, loading } = useProductStatistics(user?.uid || null);

  // Prepare data for pie charts - MUST be called before any early returns
  const ratingPieData = useMemo(() => {
    if (!statistics) return [];
    const colors = ['#ef4444', '#f59e0b', '#eab308', '#84cc16', '#10b981'];
    return [5, 4, 3, 2, 1]
      .map((rating, index) => {
        const value =
          statistics.ratingDistribution[
            rating as keyof typeof statistics.ratingDistribution
          ];
        if (value === 0) return null;
        return {
          value,
          color: colors[index],
          label: `${rating} sao`,
          text: `${value}`,
        };
      })
      .filter(Boolean) as any[];
  }, [statistics]);

  const sentimentPieData = useMemo(() => {
    if (!statistics) return [];
    return [
      {
        value: statistics.sentimentDistribution.positive,
        color: '#10b981',
        label: 'Tích cực',
        text: `${statistics.sentimentDistribution.positive}`,
      },
      {
        value: statistics.sentimentDistribution.neutral,
        color: '#f59e0b',
        label: 'Trung tính',
        text: `${statistics.sentimentDistribution.neutral}`,
      },
      {
        value: statistics.sentimentDistribution.negative,
        color: '#ef4444',
        label: 'Tiêu cực',
        text: `${statistics.sentimentDistribution.negative}`,
      },
    ].filter(item => item.value > 0);
  }, [statistics]);

  // Prepare data for line chart (reviews over time - last 7 days)
  const lineChartData = useMemo(() => {
    if (!statistics) return [];
    const days = 7;
    const today = new Date();
    const data: { value: number; label: string }[] = [];

    // Collect all reviews with timestamps
    const allReviews: { createdAt: number }[] = [];
    statistics.productStats.forEach(product => {
      product.reviews.forEach(review => {
        if (review.createdAt) {
          allReviews.push({
            createdAt:
              typeof review.createdAt === 'string'
                ? parseInt(review.createdAt, 10)
                : review.createdAt,
          });
        }
      });
    });

    // Group by day
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);

      const dayStart = date.getTime();
      const dayEnd = dayStart + 24 * 60 * 60 * 1000;

      const count = allReviews.filter(
        review => review.createdAt >= dayStart && review.createdAt < dayEnd,
      ).length;

      const dayLabel = date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
      });

      data.push({ value: count, label: dayLabel });
    }

    return data;
  }, [statistics]);

  // Create center label components using useCallback to avoid inline component definitions
  const ratingCenterLabel = useCallback(() => {
    if (!statistics) return null;
    return (
      <View style={styles.pieCenterLabel}>
        <Text style={styles.pieCenterValue}>{statistics.totalReviews}</Text>
        <Text style={styles.pieCenterText}>Đánh giá</Text>
      </View>
    );
  }, [statistics, styles]);

  const sentimentCenterLabel = useCallback(() => {
    if (!statistics) return null;
    const total =
      statistics.sentimentDistribution.positive +
      statistics.sentimentDistribution.neutral +
      statistics.sentimentDistribution.negative;
    return (
      <View style={styles.pieCenterLabel}>
        <Text style={styles.pieCenterValue}>{total}</Text>
        <Text style={styles.pieCenterText}>Tổng</Text>
      </View>
    );
  }, [statistics, styles]);

  // Early returns AFTER all hooks
  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>
            Bạn cần đăng nhập để xem thống kê
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Đang tải thống kê...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!statistics) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Không có dữ liệu thống kê</Text>
        </View>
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
          <FontAwesome6
            name="arrow-left"
            size={20}
            color={theme.colors.text}
            iconStyle="solid"
          />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thống kê đánh giá</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Tổng quan */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tổng quan</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <FontAwesome6
                name="box"
                size={24}
                color={theme.colors.primary}
                iconStyle="solid"
              />
              <Text style={styles.statValue}>{statistics.totalProducts}</Text>
              <Text style={styles.statLabel}>Tổng sản phẩm</Text>
            </View>
            <View style={styles.statCard}>
              <FontAwesome6
                name="star"
                size={24}
                color={theme.colors.accent}
                iconStyle="solid"
              />
              <Text style={styles.statValue}>{statistics.totalReviews}</Text>
              <Text style={styles.statLabel}>Tổng đánh giá</Text>
            </View>
            <View style={styles.statCard}>
              <FontAwesome6
                name="chart-line"
                size={24}
                color={theme.colors.primary}
                iconStyle="solid"
              />
              <Text style={styles.statValue}>
                {statistics.averageRating.toFixed(1)}
              </Text>
              <Text style={styles.statLabel}>Điểm TB</Text>
            </View>
            <View style={styles.statCard}>
              <FontAwesome6
                name="circle-check"
                size={24}
                color="#10b981"
                iconStyle="solid"
              />
              <Text style={styles.statValue}>
                {statistics.productsWithReviews}
              </Text>
              <Text style={styles.statLabel}>Có đánh giá</Text>
            </View>
          </View>
        </View>

        {/* Phân bố Rating - Pie Chart */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Phân bố đánh giá theo sao</Text>
          <View style={styles.chartContainer}>
            {ratingPieData.length > 0 ? (
              <>
                <PieChart
                  data={ratingPieData}
                  radius={100}
                  textColor={theme.colors.text}
                  textSize={12}
                  focusOnPress
                  showGradient
                  donut
                  innerRadius={60}
                  innerCircleColor={theme.colors.background}
                  centerLabelComponent={ratingCenterLabel}
                />
                <View style={styles.legendContainer}>
                  {[5, 4, 3, 2, 1].map((rating, index) => {
                    const count =
                      statistics.ratingDistribution[
                        rating as keyof typeof statistics.ratingDistribution
                      ];
                    if (count === 0) return null;
                    const colors = [
                      '#10b981',
                      '#84cc16',
                      '#eab308',
                      '#f59e0b',
                      '#ef4444',
                    ];
                    const percentage =
                      statistics.totalReviews > 0
                        ? (count / statistics.totalReviews) * 100
                        : 0;
                    return (
                      <View key={rating} style={styles.legendItem}>
                        <View
                          style={[
                            styles.legendColor,
                            { backgroundColor: colors[index] },
                          ]}
                        />
                        <Text style={styles.legendText}>
                          {rating} sao: {count} ({percentage.toFixed(0)}%)
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : (
              <Text style={styles.noDataText}>Chưa có dữ liệu</Text>
            )}
          </View>
        </View>

        {/* Phân bố Sentiment - Pie Chart */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Phân bố cảm xúc</Text>
          <View style={styles.chartContainer}>
            {sentimentPieData.length > 0 ? (
              <>
                <PieChart
                  data={sentimentPieData}
                  radius={100}
                  textColor={theme.colors.text}
                  textSize={12}
                  focusOnPress
                  showGradient
                  donut
                  innerRadius={60}
                  innerCircleColor={theme.colors.background}
                  centerLabelComponent={sentimentCenterLabel}
                />
                <View style={styles.legendContainer}>
                  {[
                    {
                      key: 'positive',
                      label: 'Tích cực',
                      color: '#10b981',
                    },
                    { key: 'neutral', label: 'Trung tính', color: '#f59e0b' },
                    { key: 'negative', label: 'Tiêu cực', color: '#ef4444' },
                  ].map(({ key, label, color }) => {
                    const count =
                      statistics.sentimentDistribution[
                        key as keyof typeof statistics.sentimentDistribution
                      ];
                    if (count === 0) return null;
                    const totalSentiment =
                      statistics.sentimentDistribution.positive +
                      statistics.sentimentDistribution.neutral +
                      statistics.sentimentDistribution.negative;
                    const percentage =
                      totalSentiment > 0 ? (count / totalSentiment) * 100 : 0;
                    return (
                      <View key={key} style={styles.legendItem}>
                        <View
                          style={[
                            styles.legendColor,
                            { backgroundColor: color },
                          ]}
                        />
                        <Text style={styles.legendText}>
                          {label}: {count} ({percentage.toFixed(0)}%)
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </>
            ) : (
              <Text style={styles.noDataText}>Chưa có dữ liệu</Text>
            )}
          </View>
        </View>

        {/* Xu hướng đánh giá - Line Chart */}
        {statistics.totalReviews > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Xu hướng đánh giá (7 ngày gần nhất)
            </Text>
            <View style={styles.chartContainer}>
              <LineChart
                data={lineChartData}
                width={SCREEN_WIDTH - theme.spacing.lg * 4}
                height={200}
                color={theme.colors.primary}
                thickness={3}
                curved
                areaChart
                startFillColor={theme.colors.primary}
                endFillColor={theme.colors.primarySoft}
                startOpacity={0.4}
                endOpacity={0.1}
                initialSpacing={20}
                spacing={50}
                textColor={theme.colors.textMuted}
                textFontSize={11}
                hideYAxisText={false}
                yAxisColor={theme.colors.borderSoft}
                xAxisColor={theme.colors.borderSoft}
                rulesColor={theme.colors.borderSoft}
                yAxisTextStyle={styles.axisText}
                xAxisLabelTextStyle={styles.axisText}
                dataPointsColor={theme.colors.primary}
                dataPointsRadius={4}
                showVerticalLines
                verticalLinesColor={theme.colors.borderSoft}
                maxValue={Math.max(...lineChartData.map(d => d.value), 1) + 1}
              />
            </View>
          </View>
        )}

        {/* Top sản phẩm */}
        {statistics.productStats.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Top sản phẩm được đánh giá nhiều nhất
            </Text>
            <View style={styles.topProductsList}>
              {statistics.productStats.slice(0, 5).map((product, index) => (
                <View
                  key={product.productId}
                  style={[
                    styles.topProductItem,
                    index === Math.min(statistics.productStats.length, 5) - 1 &&
                      styles.topProductItemLast,
                  ]}
                >
                  <View style={styles.topProductRank}>
                    <Text style={styles.topProductRankText}>#{index + 1}</Text>
                  </View>
                  <View style={styles.topProductInfo}>
                    <Text style={styles.topProductName} numberOfLines={1}>
                      {product.productName}
                    </Text>
                    <View style={styles.topProductStats}>
                      <Text style={styles.topProductStatText}>
                        {product.totalReviews} đánh giá
                      </Text>
                      <Text style={styles.topProductStatText}>•</Text>
                      <Text style={styles.topProductStatText}>
                        ★ {product.averageRating.toFixed(1)}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Empty state */}
        {statistics.totalReviews === 0 && (
          <View style={styles.emptyContainer}>
            <FontAwesome6
              name="chart-bar"
              size={64}
              color={theme.colors.textMuted}
              iconStyle="solid"
              style={styles.emptyIcon}
            />
            <Text style={styles.emptyTitle}>Chưa có đánh giá nào</Text>
            <Text style={styles.emptyText}>
              Khi sản phẩm của bạn nhận được đánh giá, thống kê sẽ hiển thị ở
              đây
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export default StatisticsScreen;

const useStyles = makeThemedStyles(theme =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    backBtn: {
      width: 40,
      height: 40,
      justifyContent: 'center',
      alignItems: 'center',
    },
    headerTitle: {
      flex: 1,
      textAlign: 'center',
      fontSize: 20,
      fontWeight: '700',
      color: theme.colors.text,
    },
    scrollContent: {
      padding: theme.spacing.lg,
    },
    section: {
      marginBottom: theme.spacing.xl,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: theme.spacing.md,
    },
    statsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.md,
    },
    statCard: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      ...theme.shadow.soft,
    },
    statValue: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
      marginTop: theme.spacing.sm,
    },
    statLabel: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginTop: 4,
    },
    chartContainer: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      alignItems: 'center',
    },
    pieCenterLabel: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    pieCenterValue: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
    },
    pieCenterText: {
      fontSize: 12,
      color: theme.colors.textMuted,
      marginTop: 4,
    },
    legendContainer: {
      marginTop: theme.spacing.md,
      width: '100%',
    },
    legendItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: theme.spacing.sm,
    },
    legendColor: {
      width: 16,
      height: 16,
      borderRadius: 8,
      marginRight: theme.spacing.sm,
    },
    legendText: {
      fontSize: 13,
      color: theme.colors.text,
      fontWeight: '500',
    },
    noDataText: {
      fontSize: 14,
      color: theme.colors.textMuted,
      textAlign: 'center',
      paddingVertical: theme.spacing.lg,
    },
    topProductsList: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.lg,
      padding: theme.spacing.md,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
    },
    topProductItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: theme.spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    topProductItemLast: {
      borderBottomWidth: 0,
    },
    topProductRank: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: theme.colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: theme.spacing.md,
    },
    topProductRankText: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    topProductInfo: {
      flex: 1,
    },
    topProductName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 4,
    },
    topProductStats: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    topProductStatText: {
      fontSize: 12,
      color: theme.colors.textMuted,
    },
    center: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: theme.spacing.xl,
    },
    loadingText: {
      marginTop: theme.spacing.md,
      color: theme.colors.textMuted,
      fontSize: 14,
    },
    emptyContainer: {
      alignItems: 'center',
      paddingVertical: theme.spacing.xl,
    },
    emptyIcon: {
      marginBottom: theme.spacing.lg,
      opacity: 0.5,
    },
    emptyTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: theme.spacing.sm,
    },
    emptyText: {
      color: theme.colors.textMuted,
      textAlign: 'center',
      fontSize: 14,
      lineHeight: 20,
    },
    axisText: {
      color: theme.colors.textMuted,
      fontSize: 10,
    },
  }),
);
