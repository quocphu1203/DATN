"""
Module để load và quản lý model, tokenizer
"""
import os
import pickle
import tensorflow as tf
from pathlib import Path

# Custom layer for sentiment_analysis_model2
@tf.keras.utils.register_keras_serializable()
class AttentionLayer(tf.keras.layers.Layer):
    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        self.supports_masking = True

    def build(self, input_shape):
        self.W = self.add_weight(
            name="att_weight",
            shape=(input_shape[-1], 1),
            initializer="glorot_uniform",
            trainable=True
        )
        super().build(input_shape)

    def call(self, inputs, mask=None):
        # inputs: (batch, time_steps, hidden_dim)

        # (batch, time_steps, 1)
        score = tf.matmul(inputs, self.W)

        if mask is not None:
            mask = tf.cast(mask, tf.float32)
            mask = tf.expand_dims(mask, -1)
            score += (1.0 - mask) * -1e9 

        attention_weights = tf.nn.softmax(score, axis=1)

        context_vector = tf.reduce_sum(attention_weights * inputs, axis=1)
        return context_vector

    def compute_mask(self, inputs, mask=None):
        return None


# Global variables
_loaded_model = None
_tokenizer = None
_max_len = 100

# Paths
BASE_DIR = Path(__file__).parent.parent
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "sentiment_analysis_model.h5"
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

