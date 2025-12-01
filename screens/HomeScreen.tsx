import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../contexts/AuthContext';
import { categories, products } from '../mock/data';

interface HomeScreenProps {
  navigation: any;
}

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    Alert.alert('Đăng xuất', 'Bạn có chắc chắn muốn đăng xuất?', [
      {
        text: 'Hủy',
        style: 'cancel',
      },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
            navigation.navigate('Login');
          } catch (error: any) {
            Alert.alert('Lỗi', error.message);
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll_view}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.logo}>AnimeStore</Text>

          <View style={styles.headerRight}>
            <Text style={styles.icon}>🔍</Text>
            <Text style={styles.icon}>🛒</Text>
            {user ? (
              <TouchableOpacity onPress={handleSignOut}>
                <Text style={styles.icon}>👤</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.icon}>👤</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* BANNER */}
        <Image
          source={{ uri: 'https://placehold.co/400x180.png?text=Anime+Banner' }}
          style={styles.banner}
        />

        {/* CATEGORY */}
        <Text style={styles.sectionTitle}>Danh mục</Text>
        <View style={styles.categoryList}>
          {categories.map(cat => (
            <TouchableOpacity key={cat.id} style={styles.categoryItem}>
              <Image source={cat.icon} style={styles.categoryIcon} />
              <Text style={styles.categoryText}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* PRODUCT LIST */}
        <Text style={styles.sectionTitle}>Sản phẩm hot</Text>

        <View style={styles.productContainer}>
          {products.map(item => (
            <TouchableOpacity
              key={item.id}
              style={styles.productCard}
              onPress={() =>
                navigation.navigate('ProductDetail', { product: item })
              }
            >
              <Image
                source={item.img}
                style={styles.productImg}
                resizeMode="cover"
              />
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.productPrice}>{item.price}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 15,
    backgroundColor: '#fff',
  },

  scroll_view: {
    paddingBottom: 30,
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  logo: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#6A5ACD',
  },

  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },

  icon: {
    fontSize: 24,
  },

  banner: {
    width: '100%',
    height: 160,
    borderRadius: 12,
    marginVertical: 15,
    borderWidth: 1,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 10,
  },

  categoryList: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },

  categoryItem: {
    alignItems: 'center',
    borderWidth: 1,
  },

  categoryIcon: {
    width: 60,
    height: 60,
  },

  categoryText: {
    marginTop: 5,
    fontSize: 14,
  },

  productContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  productCard: {
    width: '48%',
    backgroundColor: '#fafafa',
    borderRadius: 10,
    padding: 8,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },

  productImg: {
    width: '100%',
    height: 140,
    borderRadius: 10,
    borderWidth: 1,
  },

  productName: {
    fontSize: 14,
    marginTop: 8,
  },

  productPrice: {
    color: '#FF6F91',
    fontWeight: 'bold',
    marginTop: 4,
  },
});

export default HomeScreen;
