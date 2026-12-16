import * as cheerio from 'cheerio'
import type { Element } from 'domhandler'
import cssobj from 'cssobj'
import Passage from './passage'
import MarkusDoc from './markusDoc'
import unicodeUtil from './utfsUtil'
import type { DocAttributes, TagConfig } from '@/types'

const obj: Record<string, { color: string }> = {}
const result = cssobj(obj as Record<string, unknown>)

interface AttribCarrier {
  attribs: Record<string, string>
}

/**
 * Find markup spans by their stable MARKUS UUID and optionally decode
 * Unicode-escaped entity ID attributes in place.
 */
export function getTagsById(
  content: string,
  ids: string[],
  toUnicodeFields: string[] = []
): Element[] {
  const $ = cheerio.load(
    content,
    { sourceCodeLocationInfo: false } as cheerio.CheerioOptions,
    false
  )
  return ids
    .map((id) =>
      $(`.doc span[data-markus-markup-id='${id}']`).toArray()
    )
    .flat()
    .map((x) => {
      const carrier = x as unknown as AttribCarrier
      toUnicodeFields.forEach((field) => {
        if (carrier.attribs && field in carrier.attribs) {
          carrier.attribs[field] = unicodeUtil.toUnicode(carrier.attribs[field])
        }
      })
      return x
    })
}

/**
 * Parse an imported MARKUS HTML string into passages and document metadata.
 * Unknown wrapper elements are removed by the legacy MARKUS normalization
 * rules, while markup and passage spans remain available for editing.
 */
export function parse(content: string, fileName?: string): MarkusDoc {
  const $ = cheerio.load(
    content,
    { sourceCodeLocationInfo: true } as cheerio.CheerioOptions,
    false
  )

  $(".doc span:not([class='commentContainer'],[type])").contents().unwrap()
  $('.doc :not(pre:first-child,span)').contents().unwrap()

  const metadata = ($('div.doc').attr() ?? {}) as unknown as DocAttributes
  if (typeof metadata.tag === 'string') {
    metadata.tag = unicodeUtil.toUnicode(metadata.tag)
  }
  metadata.metadata =
    typeof metadata.metadata === 'string' && metadata.metadata.length > 0
      ? JSON.parse(unicodeUtil.toUnicode(metadata.metadata))
      : {}

  // Refresh stylesheet for tag colors
  Object.keys(obj).forEach((key) => delete obj[key])
  const tagConfig = JSON.parse(metadata.tag) as TagConfig
  Object.entries(tagConfig).reduce((acc, [name, cfg]) => {
    acc[`pre.markusDoc span.markup.${name}`] = { color: cfg.color }
    return acc
  }, obj)
  result.update()

  const contents: Passage[] = $('span.passage')
    .toArray()
    .map((x, i) => {
      const $x = $(x)
      const comments = $x
        .contents()
        .toArray()
        .filter((c) => $(c).attr('class') === 'commentContainer')
        .map((c) => {
          const raw = $(c).attr('value') ?? ''
          return JSON.parse(unicodeUtil.toUnicode(raw)) as string[]
        })
        .flat()

      const html = $x
        .contents()
        .toArray()
        .filter((c) => $(c).attr('class') !== 'commentContainer')
        .map((c) => $.html(c))
        .join('')

      return new Passage(i, comments, html)
    })

  return new MarkusDoc(
    $('div.doc').attr('filename') ?? '',
    contents,
    metadata,
    content,
    fileName
  )
}
