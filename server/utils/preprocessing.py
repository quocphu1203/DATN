"""
Module xử lý preprocessing và prediction
"""
import numpy as np
from tensorflow.keras.preprocessing.sequence import pad_sequences
from fastapi import HTTPException
from typing import List, Dict

from utils.model_loader import get_model, get_tokenizer, get_max_len


def preprocess_text(text: str) -> List[int]:
    """Chuyển đổi text thành sequence sử dụng tokenizer thực tế"""
    try:
        tokenizer = get_tokenizer()
        # Sử dụng tokenizer giống như trong Colab
        sequence = tokenizer.texts_to_sequences([text])[0]
        return sequence
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))


def predict_sentiment(reviews: List[str]) -> List[Dict]:
    """Dự đoán sentiment cho danh sách reviews"""
    try:
        model = get_model()
        tokenizer = get_tokenizer()
        max_len = get_max_len()
    except RuntimeError as e:
        raise HTTPException(status_code=500, detail=str(e))
    
    # Chuyển đổi text thành sequences
    new_sequences = []
    for review in reviews:
        sequence = preprocess_text(review)
        new_sequences.append(sequence)
    
    # Pad sequences
    new_X = pad_sequences(new_sequences, maxlen=max_len, padding='post')
    
    # Dự đoán
    predictions = model.predict(new_X, verbose=0)
    
    # Xử lý kết quả
    results = []
    for review, prediction in zip(reviews, predictions):
        # prediction có thể là array hoặc scalar
        score = float(prediction[0] if isinstance(prediction, np.ndarray) else prediction)
        sentiment = "positive" if score > 0.5 else "negative"
        
        results.append({
            "review": review,
            "score": score,
            "sentiment": sentiment
        })
    
    return results

