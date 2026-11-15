import { Alert, Platform } from 'react-native'
import { t } from '@/i18n'

/**
 * React Native Web maps Alert.alert to window.alert, which shows the title and
 * message but drops every button -- so on the web build each confirmation
 * dialog rendered as a plain OK box and the action behind it never ran.
 * Approving a payment, starting a circle and logging out all silently did
 * nothing there. Use these helpers instead of Alert.alert for anything the
 * user has to confirm or acknowledge.
 */
export function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  opts?: { confirmLabel?: string; cancelLabel?: string; destructive?: boolean },
): void {
  const confirmLabel = opts?.confirmLabel ?? t('common.confirm')
  const cancelLabel = opts?.cancelLabel ?? t('common.cancel')

  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm(message ? `${title}\n\n${message}` : title)) void onConfirm()
    }
    return
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    {
      text: confirmLabel,
      style: opts?.destructive ? 'destructive' : 'default',
      onPress: () => { void onConfirm() },
    },
  ])
}

/** A one-button message. Runs onDismiss once the user acknowledges it. */
export function notify(title: string, message?: string, onDismiss?: () => void): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(message ? `${title}\n\n${message}` : title)
    }
    onDismiss?.()
    return
  }

  Alert.alert(
    title,
    message ?? '',
    onDismiss ? [{ text: t('common.confirm'), onPress: onDismiss }] : undefined,
  )
}
