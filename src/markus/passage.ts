import * as cheerio from 'cheerio'
import type { CheerioAPI, Cheerio } from 'cheerio'
import type { Element } from 'domhandler'
import { v4 as uuidv4 } from 'uuid'
import _unicodeUtil, { type UtfsUtil } from './utfsUtil'

class Passage {
  private _id: number
  private _comments: string[]
  private _$: CheerioAPI
  private _html: string
  private _changed: boolean

  unicodeUtil: UtfsUtil = _unicodeUtil

  constructor(id: number, comments: string[] = [], content: string = '') {
    this._id = id
    this._comments = comments
    this._$ = cheerio.load(
      content,
      { sourceCodeLocationInfo: true } as cheerio.CheerioOptions,
      false
    )
    const old = this._$('span.markup[data-markus-markup-id]').toArray().length
    this._$('span.markup')
      .toArray()
      .forEach((markup) => {
        const $m = this._$(markup)
        $m.attr(
          'data-markus-markup-id',
          $m.attr('data-markus-markup-id') || uuidv4()
        )
      })
    this._html = this._$.root().html() ?? ''
    this._changed =
      old !== this._$('span.markup[data-markus-markup-id]').toArray().length
  }

  get isChanged(): boolean {
    return this._changed
  }
  get id(): number {
    return this._id
  }
  get comments(): string[] {
    return this._comments
  }
  get html(): string {
    return this._html
  }
  get contents(): Cheerio<any> {
    return this._$.root().contents()
  }
  get $(): CheerioAPI {
    return this._$
  }

  removeTag = (node: Element): void => {
    this._$(node).replaceWith(this._$(node).text())
    this._changed = true
    this._html = this._$.root().html() ?? ''
  }

  updateNode = (node: Element, id: string): void => {
    if (node.attribs && 'cbdbid' in node.attribs) {
      this._$(node).attr('cbdbid', id)
    } else {
      const type = this._$(node).attr('type')
      if (type) {
        const entries = Object.entries(node.attribs)
        const existingIdAttr = entries.find(([name]) => {
          const normalized = name.toLowerCase()
          return normalized === 'data-time-period' ||
            normalized === `${type.toLowerCase()}_id`
        })
        if (existingIdAttr) {
          this._$(node).attr(existingIdAttr[0], id)
        } else {
          this._$(node).attr(`${type.toLowerCase()}_id`, id)
        }
      }
    }
    this._changed = true
    this._html = this._$.root().html() ?? ''
  }

  replaceNode = (node: Element | unknown, content: string): void => {
    this._$(node as Element).replaceWith(content)
    this._$('span.markup')
      .toArray()
      .forEach((markup) => {
        const $m = this._$(markup)
        $m.attr(
          'data-markus-markup-id',
          $m.attr('data-markus-markup-id') || uuidv4()
        )
      })
    this._changed = true
    this._html = this._$.root().html() ?? ''
  }

  getTags = ({ raw = false }: { raw?: boolean } = {}): string[] | Element[] => {
    const $ = this._$
    if (raw) {
      return $('span.markup').toArray()
    }
    return $('span.markup')
      .toArray()
      .map((x) => $.html(x))
  }

  getTagsInstances = ({ raw = false }: { raw?: boolean } = {}): Record<
    string,
    string[]
  > => {
    const $ = this._$
    return $('span.markup')
      .toArray()
      .map((x) => {
        const obj: Record<string, string> = {}
        const type = $(x).attr('type') ?? ''
        obj[type] = raw ? $.html(x) : $(x).text()
        return obj
      })
      .reduce<Record<string, string[]>>((acc, x) => {
        const [k, v] = Object.entries(x)[0]
        acc[k] = acc[k] ?? []
        acc[k].push(v)
        acc[k] = acc[k].filter((x, i, arr) => arr.indexOf(x) === i)
        return acc
      }, {})
  }

  getTagTypes = (): string[] => {
    const $ = this._$
    return $('span.markup')
      .toArray()
      .map((x) => $(x).attr('type') ?? '')
      .filter((x, i, arr) => arr.indexOf(x) === i)
  }

  /** Count markup spans of a given tag type within this passage. */
  countMarkupByType = (type: string): number => {
    return this._$(`span.markup[type='${type}']`).toArray().length
  }

  /**
   * Unwrap every markup span of `type` (replacing it with its plain text
   * content). Returns the number of spans that were removed.
   */
  removeMarkupByType = (type: string): number => {
    const $ = this._$
    const matches = $(`span.markup[type='${type}']`).toArray()
    matches.forEach((node) => {
      $(node).replaceWith($(node).text())
    })
    if (matches.length > 0) {
      this._changed = true
      this._html = this._$.root().html() ?? ''
    }
    return matches.length
  }

  toString(): string {
    const comments = JSON.stringify(
      this._comments.map((x) => _unicodeUtil.escapeUnicode(x))
    )
    const safeComments = comments
      .replace(/&/gm, '&amp;')
      .replace(/"/gm, '&quot;')
      .replace(/'/gm, '&apos;')
      .replace(/</gm, '&lt;')
      .replace(/>/gm, '&gt;')

    return `<span class="passage" type="passage" id="passage${this._id}"><span class="commentContainer" value="${safeComments}" data-markus-noofcomment="${this._comments.length}"><span class="glyphicon glyphicon-comment" type="commentIcon" style="" aria-hidden="true" data-markus-passageid="passage${this._id}"></span></span>${this._html}</span>`
  }

  toExport(): string {
    return this.toString()
  }
}

export default Passage
