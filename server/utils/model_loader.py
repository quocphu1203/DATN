"""
Module để load và quản lý model, tokenizer
"""
import os
import pickle
import tensorflow as tf
from pathlib import Path

# Global variables
_loaded_model = None
_tokenizer = None
_max_len = 100

# Paths
BASE_DIR = Path(__file__).parent.parent
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "sentiment_analysis_model1.h5"
TOKENIZER_PATH = MODELS_DIR / "tokenizer.pkl"
CONFIG_PATH = MODELS_DIR / "model_config.pkl"


def load_model():
    """Load model và tokenizer khi server khởi động"""
    global _loaded_model, _tokenizer, _max_len
    
    # Load model
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model file not found: {MODEL_PATH}")
    
    _loaded_model = tf.keras.models.load_model(str(MODEL_PATH))
    print(f"Model loaded successfully from {MODEL_PATH}")
    
    # Load tokenizer
    if not TOKENIZER_PATH.exists():
        raise FileNotFoundError(
            f"Tokenizer file not found: {TOKENIZER_PATH}\n"
            "Please create tokenizer.pkl using scripts/save_tokenizer_from_colab.py"
        )
    
    with open(TOKENIZER_PATH, 'rb') as f:
        _tokenizer = pickle.load(f)
    print(f"Tokenizer loaded successfully from {TOKENIZER_PATH}")
    
    # Load config để lấy max_len chính xác
    if CONFIG_PATH.exists():
        with open(CONFIG_PATH, 'rb') as f:
            config = pickle.load(f)
            _max_len = config.get('max_len', _max_len)
        print(f"Config loaded: max_len={_max_len}")
    
    print(f"Using max_len: {_max_len}")
    print("Model and tokenizer ready for predictions!")
    
    return _loaded_model, _tokenizer, _max_len


def get_model():
    """Lấy loaded model"""
    if _loaded_model is None:
        raise RuntimeError("Model not loaded. Call load_model() first.")
    return _loaded_model


def get_tokenizer():
    """Lấy loaded tokenizer"""
    if _tokenizer is None:
        raise RuntimeError("Tokenizer not loaded. Call load_model() first.")
    return _tokenizer


def get_max_len():
    """Lấy max_len"""
    return _max_len

