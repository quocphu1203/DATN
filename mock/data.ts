import { Review } from '../types/review';

export const categories = [
  {
    id: 1,
    name: 'Figure',
    icon: { uri: 'https://placehold.co/80x80/cccccc/000000.png?text=Figure' },
  },
  {
    id: 2,
    name: 'Áo',
    icon: { uri: 'https://placehold.co/80x80/cccccc/000000.png?text=Shirt' },
  },
  {
    id: 3,
    name: 'Poster',
    icon: { uri: 'https://placehold.co/80x80/cccccc/000000.png?text=Poster' },
  },
  {
    id: 4,
    name: 'Phụ kiện',
    icon: {
      uri: 'https://placehold.co/80x80/cccccc/000000.png?text=Accessory',
    },
  },
];

export const products = [
  {
    id: 1,
    name: 'Luffy Gear 5 Figure',
    price: '750.000đ',
    img: { uri: 'https://placehold.co/400x400/cccccc/000000.png?text=Figure' },
  },
  {
    id: 2,
    name: 'Gojo Satoru Hoodie',
    price: '350.000đ',
    img: { uri: 'https://placehold.co/400x400/cccccc/000000.png?text=Hoodie' },
  },
  {
    id: 3,
    name: 'Zenitsu Poster',
    price: '120.000đ',
    img: { uri: 'https://placehold.co/400x400/cccccc/000000.png?text=Poster' },
  },
  {
    id: 4,
    name: 'Nezuko Keychain',
    price: '60.000đ',
    img: {
      uri: 'https://placehold.co/400x400/cccccc/000000.png?text=Keychain',
    },
  },
];

export const mockReviews: Review[] = [
  {
    id: '1',
    userName: 'Yuki',
    rating: 5,
    content:
      'Figure chi tiết rất đẹp, màu sơn chuẩn như trong anime. Đóng gói chắc chắn.',
    mediaUrl: 'https://example.com/review-yuki.mp4',
  },
  {
    id: '2',
    userName: 'Kazu',
    rating: 4.5,
    content:
      'Chất lượng nhựa tốt, khớp đứng vững. Tuy nhiên base hơi đơn giản.',
    mediaUrl: 'https://example.com/review-kazu-audio.mp3',
  },
  {
    id: '3',
    userName: 'Miku',
    rating: 4,
    content:
      'Tổng thể ổn, phù hợp giá tiền. Nếu có thêm effect part thì sẽ hoàn hảo.',
  },
];
