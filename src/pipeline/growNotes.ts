/** Private notes start at about three lines and grow with the text. */
export const NOTES_MIN_LINES = 3

export function notesMinHeightPx(lineHeightPx: number, paddingPx: number, borderPx: number): number {
  const line = Number.isFinite(lineHeightPx) && lineHeightPx > 0 ? lineHeightPx : 22
  const padding = Number.isFinite(paddingPx) && paddingPx > 0 ? paddingPx : 0
  const border = Number.isFinite(borderPx) && borderPx > 0 ? borderPx : 0
  return Math.ceil(NOTES_MIN_LINES * line + padding + border)
}

export function fitNotesHeight(scrollHeight: number, minHeight: number): number {
  const content = Number.isFinite(scrollHeight) && scrollHeight > 0 ? scrollHeight : 0
  const floor = Number.isFinite(minHeight) && minHeight > 0 ? minHeight : 0
  return Math.max(Math.ceil(content), Math.ceil(floor))
}

export function fitNotesTextarea(textarea: HTMLTextAreaElement): void {
  const style = window.getComputedStyle(textarea)
  const lineHeight = Number.parseFloat(style.lineHeight)
  const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom)
  const border = Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderBottomWidth)
  const minHeight = notesMinHeightPx(lineHeight, padding, border)
  textarea.style.height = 'auto'
  textarea.style.overflowY = 'hidden'
  const borderBox = style.boxSizing === 'border-box'
  const fitted = fitNotesHeight(textarea.scrollHeight + (borderBox ? border : 0), minHeight)
  textarea.style.height = `${fitted}px`
  if (textarea.scrollHeight > textarea.clientHeight) {
    textarea.style.height = `${fitNotesHeight(textarea.scrollHeight + (borderBox ? border : 0), minHeight)}px`
  }
}
