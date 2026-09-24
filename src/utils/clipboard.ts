/**
 * Clipboard copy with graceful fallbacks.
 *
 * Why this exists: `navigator.clipboard` is **only** available in a secure
 * context (https, or http on localhost). On `http://<lan-ip>:5173` it is
 * `undefined`, so the previous `navigator.clipboard.writeText(text)` calls threw
 * a TypeError, the promise rejection was never handled, and the UI gave no
 * feedback at all — the "Copy" buttons appeared to do nothing.
 *
 * Strategy:
 *   1. async Clipboard API (secure context, requires a user gesture)
 *   2. hidden <textarea> + document.execCommand('copy') — works over plain http
 *      and in older browsers
 *   3. report failure so the UI can tell the user what to do instead
 *
 * Never throws: always resolves to true/false.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false

  // 1 ── Async Clipboard API
  try {
    const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined
    const isSecure = typeof window === 'undefined' ? false : window.isSecureContext !== false
    if (clipboard?.writeText && isSecure) {
      await clipboard.writeText(text)
      return true
    }
  } catch {
    // Permission denied / document not focused — fall through to the legacy path.
  }

  // 2 ── Legacy fallback
  try {
    if (typeof document === 'undefined') return false

    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    // Keep it off-screen but still selectable.
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.left = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)

    // Preserve whatever the user had selected.
    const selection = document.getSelection()
    const previousRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null

    area.select()
    area.setSelectionRange(0, text.length)

    const ok = document.execCommand('copy')
    document.body.removeChild(area)

    if (previousRange && selection) {
      selection.removeAllRanges()
      selection.addRange(previousRange)
    }

    return ok
  } catch {
    return false
  }
}

export default copyToClipboard
