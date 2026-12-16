import DOMPurify from 'dompurify'

/**
 * Sanitizes imported MARKUS HTML before Vue inserts it into the DOM.
 * This keeps annotation spans and their data attributes while blocking executable markup.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return ''

  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['obj-id'],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'style', 'link', 'meta'],
  })
}
