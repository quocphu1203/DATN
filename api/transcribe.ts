import { SERVER_URL } from '../config/env';

export const uploadAudioForTranscribe = async (audioFile: {
  uri: string;
  name: string;
  type: string;
}) => {
  const formData = new FormData();

  formData.append('audio', {
    uri: audioFile.uri,
    name: audioFile.name,
    type: audioFile.type,
  } as any);

  const res = await fetch(SERVER_URL + '/transcribe', {
    method: 'POST',
    body: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

  if (!res.ok) {
    throw new Error('Upload failed');
  }

  return res.json(); // { transcription: "..." }
};
