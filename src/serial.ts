// Public demo only. Never put production credentials in the browser bundle.
export const demoSerial = '1913-1113'

export function serialError(input: string) {
  const code = input.trim().normalize('NFKC')
  if (!code) return 'シリアル番号を入力してください。'
  const parts = code.match(/^(\d{4})[\s‐‑–ー−-]?(\d{4})$/)
  if (!parts) return '数字8桁で入力してください。'
  if (`${parts[1]}-${parts[2]}` !== demoSerial) return 'シリアル番号が違います。'
  return ''
}

const sessionKey = 'yokohama-1913:demo-login'

export function hasSession() {
  try {
    return sessionStorage.getItem(sessionKey) === '1'
  } catch {
    return false
  }
}

export function rememberSession(loggedIn: boolean) {
  try {
    if (loggedIn) sessionStorage.setItem(sessionKey, '1')
    else sessionStorage.removeItem(sessionKey)
  } catch {
    // The in-memory session still works when storage is unavailable.
  }
}
