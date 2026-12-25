import { Alert } from 'react-native';

export const notify = (title: string, message?: string): void => Alert.alert(title, message);

export const confirm = (title: string, message: string, action: string, destructive = false): Promise<boolean> =>
  new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: action, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { onDismiss: () => resolve(false) },
    ),
  );

export const choose = <T extends string>(title: string, options: { value: T; label: string }[]): Promise<T | null> =>
  new Promise((resolve) =>
    Alert.alert(title, undefined, [
      ...options.map((o) => ({ text: o.label, onPress: () => resolve(o.value) })),
      { text: 'Cancel', style: 'cancel' as const, onPress: () => resolve(null) },
    ]),
  );

export const errorText = (e: unknown): string =>
  e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.';
