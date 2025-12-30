import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../theme';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import HomeScreen from '../screens/HomeScreen';
import SearchResultScreen from '../screens/SearchResultScreen';
import AddProductScreen from '../screens/AddProductScreen';
import MyProductsScreen from '../screens/MyProductsScreen';
import WishListScreen from '../screens/WishListScreen';

export type BottomTabParamList = {
  HomeTab: undefined;
  SearchTab: { keyword?: string };
  AddProductTab: undefined;
  MyProductsTab: undefined;
  WishListTab: undefined;
};

const Tab = createBottomTabNavigator<BottomTabParamList>();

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

const AddIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome6 name="plus" size={size} color={color} iconStyle="solid" />
);

const BoxIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome6 name="box" size={size} color={color} iconStyle="solid" />
);

const HeartIcon = ({ color, size }: { color: string; size: number }) => (
  <FontAwesome6 name="heart" size={size} color={color} iconStyle="solid" />
);

const BottomTabNavigator = () => {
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
      <Tab.Screen
        name="AddProductTab"
        component={AddProductScreen}
        options={{
          tabBarLabel: 'Thêm sản phẩm',
          tabBarIcon: AddIcon,
        }}
      />
      <Tab.Screen
        name="MyProductsTab"
        component={MyProductsScreen}
        options={{
          tabBarLabel: 'Sản phẩm của tôi',
          tabBarIcon: BoxIcon,
        }}
      />
      <Tab.Screen
        name="WishListTab"
        component={WishListScreen}
        options={{
          tabBarLabel: 'Wish-list',
          tabBarIcon: HeartIcon,
        }}
      />
    </Tab.Navigator>
  );
};

export default BottomTabNavigator;
