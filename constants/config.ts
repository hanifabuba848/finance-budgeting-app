import { Platform } from 'react-native';

/**
 * Set EXPO_PUBLIC_API_URL for physical devices (your PC's LAN IP + port).
 * Android emulator uses 10.0.2.2 to reach the host machine's localhost.
 */
export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__
    ? Platform.select({
        android: 'http://10.0.2.2:3000',
        ios: 'http://localhost:3000',
        default: 'http://localhost:3000',
      }) ?? 'http://localhost:3000'
    : '');
