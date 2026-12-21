import { Alert, AlertButton, AlertOptions, Platform } from 'react-native';

export type AlertFn = (
    title: string,
    message?: string,
    buttons?: AlertButton[],
    options?: AlertOptions
) => void;

/**
 * Web stand-in for Alert.alert, which is a no-op on react-native-web.
 * No action buttons => window.alert. Otherwise window.confirm: OK fires the
 * first non-cancel button, Cancel fires the cancel button.
 */
const webAlert: AlertFn = (title, message, buttons = []) => {
    const text = [title, message].filter(Boolean).join('\n');
    const confirmButton = buttons.find((b) => b.style !== 'cancel');
    const cancelButton = buttons.find((b) => b.style === 'cancel');

    if (!confirmButton) {
        window.alert(text);
        cancelButton?.onPress?.();
        return;
    }

    if (window.confirm(text)) {
        confirmButton.onPress?.();
    } else {
        cancelButton?.onPress?.();
    }
};

export const alert: AlertFn = Platform.OS === 'web' ? webAlert : Alert.alert;
