

from transformers import pipeline, AutoProcessor, AutoModelForPreTraining
import os
import ffmpeg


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


def transcribe_audio(audio_file):
    """
    audio_file: SpooledTemporaryFile (FastAPI UploadFile.file)
    """
    temp_audio_path = "temp_audio_input"
    processed_audio_path = None

    try:
        # ✅ FASTAPI CÁCH LƯU FILE
        with open(temp_audio_path, "wb") as f:
            f.write(audio_file.read())

        processed_audio_path = convert_to_wav(temp_audio_path)
        if processed_audio_path is None:
            raise Exception("Error processing audio file")

        result = pipe(processed_audio_path)
        return result["text"]

    finally:
        if os.path.exists(temp_audio_path):
            os.remove(temp_audio_path)
        if processed_audio_path and os.path.exists(processed_audio_path):
            os.remove(processed_audio_path)
