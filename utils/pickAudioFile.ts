import { pick, keepLocalCopy } from '@react-native-documents/picker';

export const pickAudioFile = async () => {
  try {
    // 1️⃣ Chọn audio
    const [file] = await pick({
      type: ['audio/*'],
    });

    // 2️⃣ Copy về local app (để upload ổn định)
    const [localFile] = await keepLocalCopy({
      files: [
        {
          uri: file.uri,
          fileName: file.name ?? 'audio.wav',
        },
      ],
      destination: 'documentDirectory',
    });

    if (localFile.status === 'success') {
      return {
        uri: localFile.localUri,
        name: file.name ?? 'audio.wav',
        type: file.type ?? 'audio/wav',
      };
    } else {
      throw new Error(`Failed to copy file: ${localFile.copyError}`);
    }
  } catch (e) {
    if (e instanceof Error && e.message.includes('cancelled')) return null;
    throw e;
  }
};
