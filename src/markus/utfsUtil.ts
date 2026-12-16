/**
 * Escapes all unicode (non-Latin1) characters as `&amp;#(<codepoint>);` so they
 * can be embedded inside HTML attribute strings without breaking the markup.
 */
const convertToEscapeUnicode = (source: string): string =>
  [...source]
    .map((x) =>
      x.match(/^[\x00-\xFF]*$/) ? x : `&amp;#(${x.charCodeAt(0)});`
    )
    .join('')

/**
 * Converts a unicode-escaped string (produced by `convertToEscapeUnicode`)
 * back to its original Unicode form.
 */
const convertBackToUnicode = (text: string): string => {
  const re = /&(?:amp;){0,1}#\(([^\)]{1,})\);/gm
  return text.match(re)
    ? text.replace(re, (_$0, $1) => String.fromCharCode(Number($1)))
    : text
}

export interface UtfsUtil {
  escapeUnicode: (s: string) => string
  toUnicode: (s: string) => string
}

const utfsUtil: UtfsUtil = {
  escapeUnicode: convertToEscapeUnicode,
  toUnicode: convertBackToUnicode,
}

export default utfsUtil
