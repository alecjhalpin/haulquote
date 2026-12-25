import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const on = Platform.OS === 'ios';
export const tick = (): void => {
  if (on) void Haptics.selectionAsync();
};
export const success = (): void => {
  if (on) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
};
export const warn = (): void => {
  if (on) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
};
