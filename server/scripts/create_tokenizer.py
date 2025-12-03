"""
Script để tạo và lưu tokenizer cho model sentiment analysis.
Chạy script này với dữ liệu train ban đầu của bạn để tạo tokenizer.pkl
"""
import pickle
import os
from tensorflow.keras.preprocessing.text import Tokenizer

def create_tokenizer_from_data(train_texts, num_words=10000, max_len=100):
    """
    Tạo tokenizer từ dữ liệu train
    
    Args:
        train_texts: List các câu text đã được train
        num_words: Số từ tối đa trong vocabulary (phải giống với khi train model)
        max_len: Độ dài tối đa của sequence (phải giống với khi train model)
    """
    # Tạo tokenizer mới
    tokenizer = Tokenizer(num_words=num_words, oov_token="<OOV>")
    
    # Fit tokenizer với dữ liệu train
    print(f"Fitting tokenizer on {len(train_texts)} texts...")
    tokenizer.fit_on_texts(train_texts)
    
    print(f"Vocabulary size: {len(tokenizer.word_index)}")
    
    # Lưu tokenizer
    with open('tokenizer.pkl', 'wb') as f:
        pickle.dump(tokenizer, f)
    print("Tokenizer saved to tokenizer.pkl")
    
    # Lưu config
    config = {
        'max_len': max_len,
        'num_words': num_words,
    }
    with open('model_config.pkl', 'wb') as f:
        pickle.dump(config, f)
    print(f"Config saved to model_config.pkl (max_len={max_len}, num_words={num_words})")
    
    return tokenizer

def create_tokenizer_from_file(data_file, num_words=10000, max_len=100):
    """
    Tạo tokenizer từ file chứa dữ liệu train
    
    Args:
        data_file: Đường dẫn đến file chứa dữ liệu (txt, csv, etc.)
        num_words: Số từ tối đa trong vocabulary
        max_len: Độ dài tối đa của sequence
    """
    # Đọc dữ liệu từ file
    texts = []
    
    if data_file.endswith('.csv'):
        import pandas as pd
        df = pd.read_csv(data_file)
        # Giả sử cột đầu tiên hoặc cột 'text' chứa text
        if 'text' in df.columns:
            texts = df['text'].tolist()
        else:
            texts = df.iloc[:, 0].tolist()
    elif data_file.endswith('.txt'):
        with open(data_file, 'r', encoding='utf-8') as f:
            texts = [line.strip() for line in f if line.strip()]
    else:
        raise ValueError(f"Unsupported file format: {data_file}")
    
    return create_tokenizer_from_data(texts, num_words, max_len)

if __name__ == "__main__":
    print("=" * 60)
    print("TẠO TOKENIZER CHO SENTIMENT ANALYSIS MODEL")
    print("=" * 60)
    print()
    
    # CÁCH 1: Tạo tokenizer từ dữ liệu train trực tiếp
    # Uncomment và điền dữ liệu train của bạn vào đây
    """
    train_texts = [
        "Sản phẩm rất tốt",
        "Hàng chất lượng kém",
        "Tôi rất hài lòng",
        # ... thêm tất cả các text đã được dùng để train model
    ]
    
    # Các tham số này PHẢI giống với khi bạn train model
    NUM_WORDS = 10000  # Thay bằng giá trị bạn đã dùng khi train
    MAX_LEN = 100      # Thay bằng giá trị bạn đã dùng khi train
    
    create_tokenizer_from_data(train_texts, num_words=NUM_WORDS, max_len=MAX_LEN)
    """
    
    # CÁCH 2: Tạo tokenizer từ file chứa dữ liệu train
    # Uncomment và chỉnh đường dẫn file của bạn
    """
    data_file = "train_data.csv"  # Hoặc "train_data.txt"
    NUM_WORDS = 10000  # Thay bằng giá trị bạn đã dùng khi train
    MAX_LEN = 100      # Thay bằng giá trị bạn đã dùng khi train
    
    create_tokenizer_from_file(data_file, num_words=NUM_WORDS, max_len=MAX_LEN)
    """
    
    print("""
HƯỚNG DẪN SỬ DỤNG:

CÁCH 1: Tạo tokenizer từ list dữ liệu train
1. Mở file này và uncomment phần CÁCH 1
2. Điền danh sách train_texts với tất cả các text đã dùng để train model
3. Điền NUM_WORDS và MAX_LEN giống với khi train model
4. Chạy: python create_tokenizer.py

CÁCH 2: Tạo tokenizer từ file dữ liệu
1. Mở file này và uncomment phần CÁCH 2
2. Điền đường dẫn đến file chứa dữ liệu train (CSV hoặc TXT)
3. Điền NUM_WORDS và MAX_LEN giống với khi train model
4. Chạy: python create_tokenizer.py

QUAN TRỌNG:
- NUM_WORDS và MAX_LEN PHẢI giống hệt với khi bạn train model
- Nếu không nhớ, hãy kiểm tra lại code train model của bạn
- Sau khi chạy xong, file tokenizer.pkl và model_config.pkl sẽ được tạo
""")

