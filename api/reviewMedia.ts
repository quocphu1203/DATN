import storage from '@react-native-firebase/storage';

type UploadReviewMediaParams = {
  uri: string;
  name?: string;
  mimeType?: string;
  productId: string;
  userId?: string;
};

const sanitizeName = (name?: string) => {
  if (!name) {
    return 'audio';
  }

  // Loại bỏ ký tự lạ để đường dẫn storage an toàn
  return name.replace(/[^\w.-]/g, '_').replace(/\s+/g, '_');
};

export const uploadReviewMedia = async ({
  uri,
  name,
  mimeType,
  productId,
  userId,
}: UploadReviewMediaParams) => {
  const safeName = sanitizeName(name);
  const userPart = userId || 'anonymous';
  const fileName = `${userPart}_${Date.now()}_${safeName}`;
  const path = `reviewMedia/${productId}/${fileName}`;

  const ref = storage().ref(path);

  await ref.putFile(uri, mimeType ? { contentType: mimeType } : undefined);

  return ref.getDownloadURL();
};
