import { SERVER_URL } from '../config/env';

export interface TranscribeResult {
  transcription: string;
  error?: string | null;
  message?: string | null;
}

export const uploadAudioForTranscribe = async (audioFile: {
  uri: string;
  name: string;
  type: string;
}): Promise<TranscribeResult> => {
  const formData = new FormData();

  formData.append('audio', {
    uri: audioFile.uri,
    name: audioFile.name,
    type: audioFile.type,
  } as any);

  try {
    const res = await fetch(SERVER_URL + '/transcribe', {
      method: 'POST',
      body: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    if (!res.ok) {
      // Nếu server trả về lỗi HTTP, vẫn thử parse JSON để lấy error message
      try {
        const errorData = await res.json();
        return {
          transcription: '',
          error: errorData.error || 'upload_failed',
          message: errorData.message || 'Không thể upload file để chuyển đổi',
        };
      } catch {
        return {
          transcription: '',
          error: 'upload_failed',
          message: 'Không thể kết nối đến server',
        };
      }
    }

    const result: TranscribeResult = await res.json();
    return result;
  } catch (error: any) {
    // Xử lý lỗi network hoặc lỗi khác
    return {
      transcription: '',
      error: 'network_error',
      message: error?.message || 'Lỗi kết nối mạng',
    };
  }
};
