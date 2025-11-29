import React, { createContext, useState, useEffect, useContext } from 'react';
import auth from '@react-native-firebase/auth';
import database from '@react-native-firebase/database';

export interface User {
  uid: string;
  email: string | null;
  displayName: string | null;
  createdAt?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async firebaseUser => {
      if (firebaseUser) {
        // Lấy thông tin user từ Realtime Database
        const userRef = database().ref(`users/${firebaseUser.uid}`);
        const snapshot = await userRef.once('value');
        const userData = snapshot.val();

        setUser({
          uid: firebaseUser.uid,
          email: firebaseUser.email,
          displayName: userData?.displayName || firebaseUser.displayName,
          createdAt: userData?.createdAt,
        });
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      await auth().signInWithEmailAndPassword(email, password);
    } catch (error: any) {
      let errorMessage = 'Đăng nhập thất bại. Vui lòng thử lại.';

      if (error.code === 'auth/user-not-found') {
        errorMessage = 'Email không tồn tại.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Mật khẩu không đúng.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Email không hợp lệ.';
      } else if (error.code === 'auth/user-disabled') {
        errorMessage = 'Tài khoản đã bị vô hiệu hóa.';
      }

      throw new Error(errorMessage);
    }
  };

  const signUp = async (email: string, password: string, name: string) => {
    try {
      const userCredential = await auth().createUserWithEmailAndPassword(
        email,
        password,
      );

      // Cập nhật display name
      await userCredential.user.updateProfile({
        displayName: name,
      });

      // Lưu thông tin user vào Realtime Database
      const userData = {
        uid: userCredential.user.uid,
        email: email,
        displayName: name,
        createdAt: new Date().toISOString(),
      };

      await database().ref(`users/${userCredential.user.uid}`).set(userData);
    } catch (error: any) {
      let errorMessage = 'Đăng ký thất bại. Vui lòng thử lại.';

      if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'Email đã được sử dụng.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Email không hợp lệ.';
      } else if (error.code === 'auth/weak-password') {
        errorMessage = 'Mật khẩu quá yếu.';
      }

      throw new Error(errorMessage);
    }
  };

  const signOut = async () => {
    try {
      await auth().signOut();
    } catch {
      throw new Error('Đăng xuất thất bại. Vui lòng thử lại.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
