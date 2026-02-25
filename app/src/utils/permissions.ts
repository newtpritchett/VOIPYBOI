import { Platform } from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

export async function requestMicrophonePermission(): Promise<boolean> {
  const permission = Platform.select({
    ios: PERMISSIONS.IOS.MICROPHONE,
    android: PERMISSIONS.ANDROID.RECORD_AUDIO,
  });

  if (!permission) return false;

  let status = await check(permission);

  if (status === RESULTS.DENIED) {
    status = await request(permission);
  }

  return status === RESULTS.GRANTED;
}
