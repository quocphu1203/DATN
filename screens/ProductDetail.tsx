import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import * as Progress from 'react-native-progress'; // npm install react-native-progress

interface ProductDetailProps {
  route: any;
  navigation: any;
}

const ProductDetail: React.FC<ProductDetailProps> = ({ route, navigation }) => {
  const { product } = route.params;

  // Mock AI review data
  const [reviewData, setReviewData] = useState({
    positive: 75,
    negative: 25,
    total: 120,
    top_comments: [
      'Sản phẩm rất đẹp, chất lượng tốt!',
      'Màu sắc sống động, đúng hình',
      'Giao hàng hơi chậm nhưng sản phẩm ổn',
    ],
  });

  return (
    <ScrollView style={styles.container}>
      {/* BUTTON BACK */}
      <TouchableOpacity
        style={styles.backBtn}
        onPress={() => navigation.goBack()}
      >
        <Text style={{ fontSize: 24 }}>←</Text>
      </TouchableOpacity>

      {/* PRODUCT IMAGE */}
      <Image source={product.img} style={styles.productImg} />

      {/* PRODUCT INFO */}
      <View style={styles.infoBox}>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.productPrice}>{product.price}</Text>

        {/* REVIEW SUMMARY */}
        <View style={{ marginVertical: 10 }}>
          <Text style={{ fontWeight: 'bold' }}>Đánh giá sản phẩm</Text>
          <Text>Tích cực: {reviewData.positive}%</Text>
          <Progress.Bar
            progress={reviewData.positive / 100}
            width={250}
            color="#4caf50"
            style={{ marginVertical: 5 }}
          />
          <Text>Tiêu cực: {reviewData.negative}%</Text>
          <Progress.Bar
            progress={reviewData.negative / 100}
            width={250}
            color="#f44336"
            style={{ marginVertical: 5 }}
          />
          <Text>{reviewData.total} đánh giá</Text>

          {/* TOP COMMENTS */}
          <Text style={{ marginTop: 10, fontWeight: 'bold' }}>
            Bình luận nổi bật:
          </Text>
          {reviewData.top_comments.map((cmt, index) => (
            <Text key={index} style={{ marginVertical: 2 }}>
              • {cmt}
            </Text>
          ))}
        </View>

        {/* DESCRIPTION */}
        <Text style={styles.sectionTitle}>Mô tả</Text>
        <Text style={styles.description}>
          Đây là sản phẩm anime chất lượng cao, phù hợp cho fan yêu thích sưu
          tầm. Chất liệu bền đẹp, màu sắc sắc nét, phù hợp làm quà tặng hoặc
          trưng bày.
        </Text>
      </View>

      {/* BOTTOM BUTTONS */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.addToCart}>
          <Text style={styles.btnText}>Thêm vào giỏ</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.buyNow}>
          <Text style={styles.btnText}>Mua ngay</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default ProductDetail;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  backBtn: { position: 'absolute', zIndex: 10, padding: 15 },
  productImg: { width: '100%', height: 350, resizeMode: 'cover' },
  infoBox: { padding: 20 },
  productName: { fontSize: 24, fontWeight: 'bold' },
  productPrice: {
    fontSize: 22,
    color: '#e63946',
    marginVertical: 10,
    fontWeight: 'bold',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  rating: { fontSize: 16, color: '#555' },
  sectionTitle: { marginTop: 20, fontSize: 18, fontWeight: 'bold' },
  description: { fontSize: 15, marginTop: 5, color: '#555', lineHeight: 22 },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderColor: '#ddd',
  },
  addToCart: {
    flex: 1,
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 10,
    marginRight: 10,
  },
  buyNow: {
    flex: 1,
    backgroundColor: '#e63946',
    padding: 15,
    borderRadius: 10,
  },
  btnText: {
    textAlign: 'center',
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
