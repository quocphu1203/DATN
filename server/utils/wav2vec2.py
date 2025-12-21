
from faster_whisper import WhisperModel
from transformers import pipeline, AutoProcessor, AutoModelForPreTraining
import os
import ffmpeg
import tempfile
from typing import Optional
from fastapi import UploadFile

MODEL_SIZE = "small"
DEVICE = "cpu"
COMPUTE_TYPE = "int8"
model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)

pipe = pipeline("automatic-speech-recognition",
                model="ginpham614/wav2vec2-large-xlsr-53-vietnamese-finetuned-demo-v2.0-colab")


def convert_to_wav(input_path, output_path="processed_audio.wav"):
    try:
        ffmpeg.input(input_path).output(
            output_path,
            format="wav",
            acodec="pcm_s16le",
            ar=16000,
            ac=1,
        ).run(overwrite_output=True)
        return output_path
    except Exception as e:
        print(f"Error converting file {input_path}: {e}")
        return None


def transcribe_audio(upload: UploadFile):
    """
    upload: FastAPI UploadFile
    - Lưu ra file tạm (giữ đuôi gốc nếu có) để ffmpeg nhận dạng định dạng (mp3, m4a, wav...)
    - Chuyển sang wav 16k mono trước khi feed vào pipeline
    """
    processed_audio_path: Optional[str] = None
    temp_audio_file = tempfile.NamedTemporaryFile(
        delete=False,
        suffix=os.path.splitext(upload.filename or "")[1] or ".tmp"
    )

    try:
        # Ghi nội dung upload vào file tạm
        content = upload.file.read()
        temp_audio_file.write(content)
        temp_audio_file.flush()
        temp_audio_path = temp_audio_file.name
        temp_audio_file.close()

        processed_audio_path = convert_to_wav(temp_audio_path)
        if processed_audio_path is None:
            raise Exception("Error processing audio file")

        segments, info = model.transcribe(
            temp_audio_path,
            beam_size=5,
            language="vi",
            vad_filter=True
        )

        result = pipe(processed_audio_path)
        result["text"] = " ".join(
            [segment.text for segment in segments]).strip()
        return result["text"]

    finally:
        try:
            if temp_audio_file and os.path.exists(temp_audio_file.name):
                os.remove(temp_audio_file.name)
        except Exception as cleanup_err:
            print(f"Cleanup error temp file: {cleanup_err}")

        if processed_audio_path and os.path.exists(processed_audio_path):
            try:
                os.remove(processed_audio_path)
            except Exception as cleanup_err:
                print(f"Cleanup error processed file: {cleanup_err}")
