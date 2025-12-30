import { ActivityIndicator, StyleSheet, View } from 'react-native';
import React from 'react';
import { RootStackParamList } from '../types/rootStackParamList';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../contexts/AuthContext';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ProductDetail from '../screens/ProductDetail';
import ProductReviewsScreen from '../screens/ProductReviewsScreen';
import CategoryProductsScreen from '../screens/CategoryProductsScreen';
import StatisticsScreen from '../screens/StatisticsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import EditProductScreen from '../screens/EditProductScreen';
import CategoriesScreen from '../screens/CategoriesScreen';
import BottomTabNavigator from './BottomTabNavigator';
import PublicBottomTabNavigator from './PublicBottomTabNavigator';
import { useTheme } from '../theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

const AppNavigator = () => {
  const { user, loading } = useAuth();
  const { theme, isDark } = useTheme();

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }
  return (
    <NavigationContainer
      theme={{
        dark: isDark,
        colors: {
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.text,
          border: theme.colors.borderSoft,
          notification: theme.colors.primary,
        },
        fonts: DefaultTheme.fonts,
      }}
    >
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        {user ? (
          // User is signed in - Main tabs
          <>
            <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
            <Stack.Screen name="ProductDetail" component={ProductDetail} />
            <Stack.Screen
              name="ProductReviews"
              component={ProductReviewsScreen}
            />
            <Stack.Screen
              name="CategoryProducts"
              component={CategoryProductsScreen}
            />
            <Stack.Screen name="Statistics" component={StatisticsScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="EditProduct" component={EditProductScreen} />
            <Stack.Screen name="Categories" component={CategoriesScreen} />
          </>
        ) : (
          // User is NOT signed in - Public access
          <>
            <Stack.Screen
              name="PublicTabs"
              component={PublicBottomTabNavigator}
            />
            <Stack.Screen name="ProductDetail" component={ProductDetail} />
            <Stack.Screen
              name="ProductReviews"
              component={ProductReviewsScreen}
            />
            <Stack.Screen
              name="CategoryProducts"
              component={CategoryProductsScreen}
            />
            <Stack.Screen name="Categories" component={CategoriesScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
  },
});
