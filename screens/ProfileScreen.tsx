import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { useTheme, makeThemedStyles } from '../theme';

const ProfileScreen: React.FC<any> = ({ navigation }) => {
  const { user, signOut } = useAuth();
  const { toggleTheme, mode } = useTheme();
  const styles = useStyles();

  const handleLogout = async () => {
    await signOut();
    // Navigation will be handled automatically by AppNavigator when user state changes
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Hồ sơ</Text>
        <View style={styles.backBtn} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(user?.displayName || user?.email || 'U')[0]?.toUpperCase()}
            </Text>
          </View>
          <Text style={styles.nameText}>
            {user?.displayName || 'Người dùng'}
          </Text>
          <Text style={styles.emailText}>{user?.email}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tài khoản</Text>
          <TouchableOpacity style={styles.row}>
            <Text style={styles.rowLabel}>UID</Text>
            <Text style={styles.rowValue}>{user?.uid}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.row} onPress={toggleTheme}>
            <Text style={styles.rowLabel}>Chế độ giao diện</Text>
            <Text style={styles.rowValue}>
              {mode === 'dark' ? 'Tối' : 'Sáng'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

export default ProfileScreen;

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
    backIcon: {
      fontSize: 22,
      color: theme.colors.text,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    content: {
      padding: theme.spacing.lg,
    },
    card: {
      alignItems: 'center',
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.xl,
      paddingVertical: theme.spacing.xl,
      paddingHorizontal: theme.spacing.lg,
      borderWidth: 1,
      borderColor: theme.colors.borderSoft,
      marginBottom: theme.spacing.xl,
    },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: theme.colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: theme.spacing.md,
    },
    avatarText: {
      fontSize: 32,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    nameText: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    emailText: {
      marginTop: 4,
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    section: {
      marginBottom: theme.spacing.xl,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: theme.spacing.sm,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.borderSoft,
    },
    rowLabel: {
      fontSize: 13,
      color: theme.colors.textMuted,
    },
    rowValue: {
      fontSize: 13,
      color: theme.colors.text,
    },
    logoutBtn: {
      marginTop: theme.spacing.lg,
      backgroundColor: theme.colors.danger,
      borderRadius: theme.radius.lg,
      paddingVertical: 12,
      alignItems: 'center',
    },
    logoutText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: 14,
    },
  }),
);
