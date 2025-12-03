"""
Script để lưu tokenizer và config từ Colab.
Chạy script này trong Colab sau khi train model để lưu tokenizer và config.

CÁCH SỬ DỤNG:
1. Copy code này vào một cell trong Colab notebook của bạn
2. Đảm bảo bạn đã có biến `tokenizer` và `max_len` từ quá trình train
3. Chạy cell để tải file tokenizer.pkl và model_config.pkl về máy
4. Copy 2 file này vào thư mục server/
"""

import pickle
from google.colab import files

# TODO: Đảm bảo bạn đã có các biến này từ quá trình train
# tokenizer = your_tokenizer  # Tokenizer đã được fit với dữ liệu train
# max_len = your_max_len      # max_len đã dùng khi train (ví dụ: 100)

# Kiểm tra xem tokenizer và max_len có tồn tại không
try:
    if 'tokenizer' not in globals():
        raise NameError("Biến 'tokenizer' chưa được định nghĩa. Hãy đảm bảo bạn đã train model và có tokenizer.")
    if 'max_len' not in globals():
        raise NameError("Biến 'max_len' chưa được định nghĩa. Hãy đảm bảo bạn đã có max_len từ quá trình train.")
    
    # Lưu tokenizer
    with open('tokenizer.pkl', 'wb') as f:
        pickle.dump(tokenizer, f)
    print("✓ Tokenizer saved to tokenizer.pkl")
    
    # Lưu config
    config = {
        'max_len': max_len,
        'num_words': tokenizer.num_words if hasattr(tokenizer, 'num_words') else None,
    }
    with open('model_config.pkl', 'wb') as f:
        pickle.dump(config, f)
    print(f"✓ Config saved to model_config.pkl (max_len={max_len})")
    
    # Tải file về máy
    print("\nĐang tải file về máy...")
    files.download('tokenizer.pkl')
    files.download('model_config.pkl')
    
    print("\n✓ Hoàn thành! Hãy copy 2 file tokenizer.pkl và model_config.pkl vào thư mục server/")
    
except NameError as e:
    print(f"❌ Lỗi: {e}")
    print("\nHƯỚNG DẪN:")
    print("1. Đảm bảo bạn đã chạy code train model trước đó")
    print("2. Đảm bảo bạn có biến 'tokenizer' và 'max_len' trong notebook")
    print("3. Nếu chưa có, hãy tìm lại code train model và chạy lại phần tạo tokenizer")
except Exception as e:
    print(f"❌ Lỗi không mong đợi: {e}")

