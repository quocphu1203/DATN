import Sound, { RecordBackType } from 'react-native-nitro-sound';
import { PermissionsAndroid, Platform } from 'react-native';

let recordListener: ((e: RecordBackType) => void) | null = null;

const requestMicPermission = async () => {
  if (Platform.OS === 'android') {
    try {
      const grants = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      ]);

      if (
        grants['android.permission.WRITE_EXTERNAL_STORAGE'] ===
          PermissionsAndroid.RESULTS.GRANTED &&
        grants['android.permission.READ_EXTERNAL_STORAGE'] ===
          PermissionsAndroid.RESULTS.GRANTED &&
        grants['android.permission.RECORD_AUDIO'] ===
          PermissionsAndroid.RESULTS.GRANTED
      ) {
        return true;
      } else {
        console.log('All required permissions not granted');
        return false;
      }
    } catch (err) {
      console.warn(err);
      return false;
    }
  }
};

export const startRecording = async (
  onProgress?: (e: RecordBackType) => void,
) => {
  await requestMicPermission();

  try {
    if (onProgress) {
      recordListener = onProgress;
      Sound.addRecordBackListener(onProgress);
    }

    const result = await Sound.startRecorder();
    console.log('Recording started:', result);

    return result; // thường là path file audio
  } catch (error) {
    console.error('startRecording error:', error);
    throw error;
  }
};

export const stopRecording = async () => {
  try {
    const result = await Sound.stopRecorder();

    if (recordListener) {
      Sound.removeRecordBackListener();
      recordListener = null;
    }

    console.log('Recording stopped:', result);
    return result; // path file audio
  } catch (error) {
    console.error('stopRecording error:', error);
    throw error;
  }
};
