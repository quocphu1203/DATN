import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../theme';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import HomeScreen from '../screens/HomeScreen';
import SearchResultScreen from '../screens/SearchResultScreen';

export type PublicBottomTabParamList = {
  HomeTab: undefined;
  SearchTab: { keyword?: string };
};

const Tab = createBottomTabNavigator<PublicBottomTabParamList>();

const HomeIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome6 name="house" size={size} color={color} iconStyle="solid" />
);

const SearchIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome6
    name="magnifying-glass"
    size={size}
    color={color}
    iconStyle="solid"
  />
);

const PublicBottomTabNavigator = () => {
  const { theme } = useTheme();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopWidth: 1,
          borderTopColor: theme.colors.borderSoft,
          paddingTop: 8,
          paddingBottom: 8,
          height: 60,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Trang chủ',
          tabBarIcon: HomeIcon,
        }}
      />
      <Tab.Screen
        name="SearchTab"
        component={SearchResultScreen}
        initialParams={{ keyword: '' }}
        options={{
          tabBarLabel: 'Tìm kiếm',
          tabBarIcon: SearchIcon,
        }}
      />
    </Tab.Navigator>
  );
};

export default PublicBottomTabNavigator;
