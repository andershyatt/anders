/** Turn a saved wedding website into an http(s) URL. Adds https:// when the scheme is missing. */
export function websiteHref(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return ''
  return `https://${trimmed.replace(/^\/\//, '')}`
}
