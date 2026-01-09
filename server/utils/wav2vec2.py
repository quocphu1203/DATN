
from faster_whisper import WhisperModel
from transformers import pipeline, AutoProcessor, AutoModelForPreTraining
import os
import ffmpeg
import tempfile
import json
import time
from typing import Optional, Dict, Any
from fastapi import UploadFile

MODEL_SIZE = "small"
DEVICE = "cpu"
COMPUTE_TYPE = "int8"
model = WhisperModel(MODEL_SIZE, device=DEVICE, compute_type=COMPUTE_TYPE)

pipe = pipeline("automatic-speech-recognition",
                model="ginpham614/wav2vec2-large-xlsr-53-vietnamese-finetuned-demo-v2.0-colab")


def has_audio_track(file_path: str) -> bool:
    """
    Kiểm tra xem file video/audio có track âm thanh hay không
    """
    try:
        start = time.time()
        probe = ffmpeg.probe(file_path)
        print(f"[TRANSCRIBE] ffmpeg.probe took {time.time() - start:.3f}s for {file_path}")
        audio_streams = [
            stream for stream in probe.get("streams", [])
            if stream.get("codec_type") == "audio"
        ]
        return len(audio_streams) > 0
    except Exception as e:
        print(f"Error probing file {file_path}: {e}")
        # Nếu không probe được, giả định có audio để thử convert
        return True


def convert_to_wav(input_path, output_path="processed_audio.wav"):
    try:
        convert_start = time.time()
        # Kiểm tra xem file có audio track không
        if not has_audio_track(input_path):
            return None
        
        ffmpeg.input(input_path).output(
            output_path,
            format="wav",
            acodec="pcm_s16le",
            ar=16000,
            ac=1,
        ).run(overwrite_output=True, quiet=True)
        print(f"[TRANSCRIBE] convert_to_wav took {time.time() - convert_start:.3f}s (input={input_path}, output={output_path})")
        return output_path
    except Exception as e:
        print(f"Error converting file {input_path}: {e}")
        return None


def transcribe_audio(upload: UploadFile) -> Dict[str, Any]:
    """
    upload: FastAPI UploadFile
    - Lưu ra file tạm (giữ đuôi gốc nếu có) để ffmpeg nhận dạng định dạng (mp3, m4a, wav...)
    - Chuyển sang wav 16k mono trước khi feed vào pipeline
    - Trả về dict với transcription và error info
    """
    overall_start = time.time()
    processed_audio_path: Optional[str] = None
    temp_audio_file = tempfile.NamedTemporaryFile(
        delete=False,
        suffix=os.path.splitext(upload.filename or "")[1] or ".tmp"
    )

    try:
        io_start = time.time()
        # Ghi nội dung upload vào file tạm
        content = upload.file.read()
        temp_audio_file.write(content)
        temp_audio_file.flush()
        temp_audio_path = temp_audio_file.name
        temp_audio_file.close()
        print(f"[TRANSCRIBE] Write upload to temp file took {time.time() - io_start:.3f}s (size={len(content)} bytes)")

        # Kiểm tra xem file có audio track không
        if not has_audio_track(temp_audio_path):
            return {
                "transcription": "",
                "error": "no_audio",
                "message": "Video không có track âm thanh"
            }

        # 1) Tách âm thanh ra khỏi video (nếu là video) và chuẩn hoá về WAV 16k mono
        convert_start = time.time()
        processed_audio_path = convert_to_wav(temp_audio_path)
        print(f"[TRANSCRIBE] End convert_to_wav wrapper in {time.time() - convert_start:.3f}s")
        if processed_audio_path is None:
            return {
                "transcription": "",
                "error": "conversion_failed",
                "message": "Không thể xử lý file audio / tách âm thanh từ video"
            }

        # 2) Transcribe trên file WAV đã xử lý
        #    - Whisper và wav2vec2 đều làm việc trên processed_audio_path (chỉ chứa audio)
        try:
            whisper_start = time.time()
            segments, info = model.transcribe(
                processed_audio_path,
                beam_size=5,
                language="vi",
                vad_filter=True
            )
            transcribed_text = " ".join(
                [segment.text for segment in segments]).strip()
            print(f"[TRANSCRIBE] Whisper transcribe took {time.time() - whisper_start:.3f}s")
        except Exception as whisper_error:
            print(f"Whisper transcription error: {whisper_error}")
            transcribed_text = ""

        # Thử transcribe với wav2vec2 pipeline
        try:
            pipe_start = time.time()
            result = pipe(processed_audio_path)
            print(f"[TRANSCRIBE] Wav2Vec2 pipeline took {time.time() - pipe_start:.3f}s")
            pipeline_text = result.get("text", "").strip()
            
            # Ưu tiên dùng text từ Whisper nếu có, nếu không dùng pipeline
            final_text = transcribed_text if transcribed_text else pipeline_text
            
            # Nếu cả hai đều không có text, có thể là không có speech hoặc lỗi
            if not final_text:
                return {
                    "transcription": "",
                    "error": "no_speech",
                    "message": "Không thể chuyển đổi âm thanh thành văn bản. Video có thể không có lời nói hoặc chất lượng âm thanh kém."
                }
            
            return {
                "transcription": final_text,
                "error": None,
                "message": None
            }
        except Exception as pipeline_error:
            print(f"Pipeline transcription error: {pipeline_error}")
            # Nếu pipeline lỗi nhưng Whisper đã có text, vẫn trả về text đó
            if transcribed_text:
                return {
                    "transcription": transcribed_text,
                    "error": None,
                    "message": None
                }
            return {
                "transcription": "",
                "error": "transcription_failed",
                "message": "Không thể chuyển đổi âm thanh thành văn bản"
            }

    except Exception as e:
        print(f"Unexpected error in transcribe_audio: {e}")
        return {
            "transcription": "",
            "error": "unknown_error",
            "message": f"Lỗi không xác định: {str(e)}"
        }
    finally:
        print(f"[TRANSCRIBE] Total transcribe_audio time: {time.time() - overall_start:.3f}s (filename={upload.filename})")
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
