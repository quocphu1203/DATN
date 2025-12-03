# Sentiment Analysis API Server

Server FastAPI để load model AI sentiment analysis và trả về điểm số dự đoán.

## 📁 Cấu trúc thư mục

```
server/
├── main.py                 # Entry point của server
├── requirements.txt        # Dependencies
├── README.md              # Tài liệu này
│
├── api/                   # API routes
│   ├── __init__.py
│   └── routes.py          # Định nghĩa các endpoints
│
├── schemas/               # Pydantic models
│   ├── __init__.py
│   └── models.py          # Request/Response models
│
├── utils/                 # Utility functions
│   ├── __init__.py
│   ├── model_loader.py    # Load model và tokenizer
│   └── preprocessing.py   # Xử lý text và prediction
│
├── models/                # Model files (không commit vào git)
│   ├── sentiment_analysis_model1.h5
│   ├── tokenizer.pkl
│   └── model_config.pkl
│
└── scripts/               # Helper scripts
    ├── create_tokenizer.py
    ├── save_tokenizer_from_colab.py
    └── test_api.py
```

## 🚀 Cài đặt

1. Cài đặt dependencies:
```bash
pip install -r requirements.txt
```

2. Đặt các file model vào thư mục `models/`:
   - `sentiment_analysis_model1.h5` - Model đã train
   - `tokenizer.pkl` - Tokenizer đã được lưu từ Colab
   - `model_config.pkl` - Config chứa max_len

**Lưu ý:** Bạn cần tạo `tokenizer.pkl` và `model_config.pkl` từ Colab. Xem hướng dẫn trong `scripts/save_tokenizer_from_colab.py`.

## 🏃 Chạy server

```bash
cd server
python main.py
```

Hoặc sử dụng uvicorn trực tiếp:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Server sẽ chạy tại: `http://localhost:8000`

## 📡 API Endpoints

### 1. Health Check
```
GET /
```
Kiểm tra trạng thái server và model.

Response:
```json
{
  "message": "Sentiment Analysis API",
  "status": "running",
  "model_loaded": true,
  "tokenizer_loaded": true,
  "max_len": 100
}
```

### 2. Predict Single Review
```
POST /predict
Content-Type: application/json

{
  "review": "Sản phẩm bình thường"
}
```

Response:
```json
{
  "review": "Sản phẩm bình thường",
  "score": 0.45,
  "sentiment": "negative"
}
```

### 3. Predict Multiple Reviews
```
POST /predict/batch
Content-Type: application/json

{
  "reviews": [
    "Sản phẩm bình thường",
    "Hàng chất lượng kém quá, thất vọng"
  ]
}
```

Response:
```json
{
  "results": [
    {
      "review": "Sản phẩm bình thường",
      "score": 0.45,
      "sentiment": "negative"
    },
    {
      "review": "Hàng chất lượng kém quá, thất vọng",
      "score": 0.12,
      "sentiment": "negative"
    }
  ]
}
```

## 📚 API Documentation

Sau khi chạy server, truy cập:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

## 🧪 Testing

Chạy script test để kiểm tra API:
```bash
python scripts/test_api.py
```

**Lưu ý:** Đảm bảo server đang chạy trước khi test.

## 📝 Lưu ý

- `score` là điểm số từ 0 đến 1, càng gần 1 thì càng positive
- `sentiment` là "positive" nếu score > 0.5, ngược lại là "negative"
- Model và tokenizer phải được train cùng nhau để đảm bảo kết quả chính xác
- File model và tokenizer không được commit vào git (đã có trong .gitignore)
