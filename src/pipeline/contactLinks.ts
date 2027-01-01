/** Digits for tel: and sms:, keeping a leading + when the stored number has one. */
export function phoneDigits(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const plus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '')
  if (!digits) return ''
  return plus ? `+${digits}` : digits
}

export function telHref(value: string): string {
  const digits = phoneDigits(value)
  return digits ? `tel:${digits}` : ''
}

export function smsHref(value: string): string {
  const digits = phoneDigits(value)
  return digits ? `sms:${digits}` : ''
}

export function mailtoHref(value: string): string {
  const email = value.trim()
  if (!email || !email.includes('@') || /\s/.test(email)) return ''
  return `mailto:${email}`
}
