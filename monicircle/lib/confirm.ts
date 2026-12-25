import { Alert, Platform } from 'react-native'
import { t } from '@/i18n'

/**
 * React Native Web maps Alert.alert to window.alert, which shows the title and
 * message but drops every button -- so on the web build each confirmation
 * dialog rendered as a plain OK box and the action behind it never ran.
 * Approving a payment, starting a circle and logging out all silently did
 * nothing there. Use these helpers instead of Alert.alert for anything the
 * user has to confirm or acknowledge.
 *
 * 웹에서는 window.confirm / window.alert 대신 직접 띄우는 모달을 쓴다. 브라우저
 * 기본 대화상자는 탭 전체를 멈춰 세우고(자동화·테스트가 불가능해진다), 모양도
 * 앱과 전혀 따로 놀며, 일부 환경에서는 차단되기까지 한다.
 */

type DialogButton = { label: string; value: boolean; kind: 'primary' | 'ghost' | 'danger' }

function showWebDialog(
  title: string,
  message: string | undefined,
  buttons: DialogButton[],
): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(false)
      return
    }

    const overlay = document.createElement('div')
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:2147483647',
      'display:flex', 'align-items:center', 'justify-content:center',
      'background:rgba(0,0,0,0.6)', 'padding:24px',
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif',
    ].join(';')

    const card = document.createElement('div')
    card.style.cssText = [
      'background:#1c1c1e', 'color:#f2f2f7', 'border-radius:14px',
      'max-width:360px', 'width:100%', 'padding:20px',
      'box-shadow:0 12px 40px rgba(0,0,0,0.5)',
    ].join(';')

    const h = document.createElement('div')
    h.textContent = title
    h.style.cssText = 'font-size:16px;font-weight:600;margin-bottom:8px'
    card.appendChild(h)

    if (message) {
      const p = document.createElement('div')
      p.textContent = message
      p.style.cssText = 'font-size:14px;line-height:1.5;color:#c7c7cc;margin-bottom:18px;white-space:pre-wrap'
      card.appendChild(p)
    }

    const row = document.createElement('div')
    row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap'

    let settled = false
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      document.removeEventListener('keydown', onKey)
      overlay.remove()
      resolve(value)
    }

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') finish(false)
      if (e.key === 'Enter') finish(true)
    }

    for (const b of buttons) {
      const el = document.createElement('button')
      el.textContent = b.label
      el.style.cssText = [
        'border:0', 'border-radius:10px', 'padding:10px 16px',
        'font-size:14px', 'font-weight:600', 'cursor:pointer',
        b.kind === 'primary' ? 'background:#4a9eff;color:#fff'
          : b.kind === 'danger' ? 'background:#ff453a;color:#fff'
          : 'background:#2c2c2e;color:#f2f2f7',
      ].join(';')
      el.onclick = () => finish(b.value)
      row.appendChild(el)
    }

    card.appendChild(row)
    overlay.appendChild(card)
    document.body.appendChild(overlay)
    document.addEventListener('keydown', onKey)
    ;(row.lastChild as HTMLButtonElement | null)?.focus()
  })
}

export function confirmAction(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  opts?: {
    confirmLabel?: string
    cancelLabel?: string
    destructive?: boolean
    /** 취소를 눌렀을 때 할 일. 없으면 그냥 창만 닫힌다. */
    onCancel?: () => void
  },
): void {
  const confirmLabel = opts?.confirmLabel ?? t('common.confirm')
  const cancelLabel = opts?.cancelLabel ?? t('common.cancel')

  if (Platform.OS === 'web') {
    void showWebDialog(title, message, [
      { label: cancelLabel, value: false, kind: 'ghost' },
      { label: confirmLabel, value: true, kind: opts?.destructive ? 'danger' : 'primary' },
    ]).then((ok) => {
      if (ok) void onConfirm()
      else opts?.onCancel?.()
    })
    return
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel', onPress: () => { opts?.onCancel?.() } },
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
    void showWebDialog(title, message, [
      { label: t('common.confirm'), value: true, kind: 'primary' },
    ]).then(() => onDismiss?.())
    return
  }

  Alert.alert(
    title,
    message ?? '',
    onDismiss ? [{ text: t('common.confirm'), onPress: onDismiss }] : undefined,
  )
}
