const URL_RE = /https?:\/\/[^\s<>"']+/gi

export interface NoteLink {
  href: string
  label: string
}

function trimUrl(raw: string): string {
  return raw.replace(/[),.;:]+$/g, '')
}

/** Unique http(s) URLs in Private notes, in the order they appear. */
export function noteLinks(text: string | undefined): NoteLink[] {
  const seen = new Set<string>()
  const links: NoteLink[] = []
  const source = String(text ?? '')
  for (const match of source.matchAll(URL_RE)) {
    const href = trimUrl(match[0] ?? '')
    if (!/^https?:\/\//i.test(href) || seen.has(href)) continue
    seen.add(href)
    links.push({ href, label: 'Open' })
  }
  return links
}
