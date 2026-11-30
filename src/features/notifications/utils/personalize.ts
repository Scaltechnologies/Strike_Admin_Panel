/** {name}, {{name}}, {first_name}, {firstName} — notification-service fills it with each person's first name. */
const TOKEN = /\{\{?\s*(?:first[_ ]?)?name\s*\}\}?/gi
const TOKEN_WITH_SPACE = /[ \t]*\{\{?\s*(?:first[_ ]?)?name\s*\}\}?/gi

export const NAME_TOKEN = '{name}'

export const hasName = (...texts: string[]) => texts.some((t) => new RegExp(TOKEN.source, 'i').test(t))

/** Same rules as the server: the first name in, or the placeholder (and the space before it) out. */
export function fillName(text: string, name: string | null | undefined): string {
  if (!hasName(text)) return text
  if (!name?.trim()) {
    const led = new RegExp(`^\\s*${TOKEN.source}`, 'i').test(text)
    const out = text.replace(TOKEN_WITH_SPACE, '').replace(/^[\s,]+/, '').trim()
    return led && out ? out.charAt(0).toUpperCase() + out.slice(1) : out
  }
  return text.replace(TOKEN, name.trim())
}

/** "nikhil varma" → "Nikhil"; phone numbers and blanks → null. */
export function firstNameOf(full: string | null | undefined): string | null {
  const s = full?.trim()
  if (!s || s.includes('@') || /^[+\d\s()-]+$/.test(s)) return null
  const first = s.split(/\s+/)[0].slice(0, 24)
  return first.charAt(0).toUpperCase() + first.slice(1)
}

/** Inserts text at the caret of an input/textarea (or at the end), returning the new value and caret. */
export function insertAtCaret(el: HTMLInputElement | HTMLTextAreaElement | null, value: string, insert: string, max: number) {
  const start = el?.selectionStart ?? value.length
  const end = el?.selectionEnd ?? value.length
  const before = value.slice(0, start)
  const pad = before && !/\s$/.test(before) ? ' ' : ''
  const next = (before + pad + insert + value.slice(end)).slice(0, max)
  return { next, caret: Math.min(before.length + pad.length + insert.length, next.length) }
}
