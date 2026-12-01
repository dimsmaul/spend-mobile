import { Alert, Platform } from 'react-native';

/** Yes/no question before something destructive. */
export function confirm(message: string, okLabel: string, cancelLabel: string): Promise<boolean> {
  // `Alert` does nothing on web.
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((resolve) => {
    Alert.alert(
      '',
      message,
      [
        { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
        { text: okLabel, style: 'destructive', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
