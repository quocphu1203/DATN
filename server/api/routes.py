"""
API routes cho sentiment analysis
"""
from fastapi import APIRouter, HTTPException, UploadFile, File
from schemas.models import ReviewRequest, ReviewsRequest, ReviewResponse, ReviewsResponse
from utils.wav2vec2 import transcribe_audio
from utils.preprocessing import predict_sentiment
from utils.model_loader import get_model, get_tokenizer, get_max_len

router = APIRouter()

# router hello world


@router.get("/hello")
async def hello_world():
    return {"message": "Hello, World!"}


@router.get("/")
async def root():
    """Health check endpoint"""
    try:
        model_loaded = get_model() is not None
        tokenizer_loaded = get_tokenizer() is not None
        max_len = get_max_len()
    except RuntimeError:
        model_loaded = False
        tokenizer_loaded = False
        max_len = None

    return {
        "message": "Sentiment Analysis API",
        "status": "running",
        "model_loaded": model_loaded,
        "tokenizer_loaded": tokenizer_loaded,
        "max_len": max_len
    }


@router.post("/predict", response_model=ReviewResponse)
async def predict_single_review(request: ReviewRequest):
    """Dự đoán sentiment cho một review"""
    try:
        results = predict_sentiment([request.review])
        return results[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/predict/batch", response_model=ReviewsResponse)
async def predict_multiple_reviews(request: ReviewsRequest):
    """Dự đoán sentiment cho nhiều reviews cùng lúc"""
    try:
        results = predict_sentiment(request.reviews)
        return ReviewsResponse(results=results)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/transcribe")
async def transcribe(audio: UploadFile = File(...)):
    """Transcribe audio file to text"""
    if not audio:
        raise HTTPException(status_code=400, detail="No audio file provided")

    try:
        result = transcribe_audio(audio)
        # Trả về kết quả với transcription và error info (nếu có)
        return result

    except Exception as e:
        # trả lỗi rõ ràng để client biết
        return {
            "transcription": "",
            "error": "server_error",
            "message": f"Lỗi server: {str(e)}"
        }
