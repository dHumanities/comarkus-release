/**
 * Plain-text passage splitter (legacy / sample fixture utility).
 * Original file used CommonJS `require()` which never worked under Vite.
 * Rewritten as ESM TypeScript.
 */
import Passage from './passage'

export const parse = (text: string): Passage[] =>
  text
    .replace(/\r\n/gm, '\n')
    .replace(/\n\s{1,}\n/gm, '\n\n')
    .replace(/\n{2,}/gm, '\n\n')
    .split('\n\n')
    .filter((x) => x.length > 0)
    .map((x, i) => new Passage(i, [], x))

export const sample = ''
