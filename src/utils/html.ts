import DOMPurify from 'dompurify'

/** Makes CMS-authored HTML safe for v-html (drops scripts, event handlers, etc.). */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } })
}

const HTML_TAG = /<\/?[a-z][^>]*>/i

/**
 * What someone typed as HTML: an empty line starts a paragraph, other line breaks stay. Text that already
 * has tags is taken as HTML.
 */
export function textToHtml(text: string): string {
  const value = text.replace(/\r\n?/g, '\n').trim()
  if (!value || HTML_TAG.test(value)) return value
  const escaped = value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return escaped
    .split(/\n{2,}/)
    .map((paragraph) => `<p>${paragraph.replace(/\n/g, '<br>')}</p>`)
    .join('')
}

/** The reverse, for editing: plain text when the HTML is only paragraphs, else the HTML itself. */
export function htmlToEditableText(html: string): string {
  const text = html
    .replace(/<\/p>\s*<p>/g, '\n\n')
    .replace(/<\/?p>/g, '')
    .replace(/<br\s*\/?>/g, '\n')
  if (HTML_TAG.test(text)) return html
  const plain = text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').trim()
  return HTML_TAG.test(plain) ? html : plain
}

/** Plain-text version of HTML for one-line previews. */
export function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}
