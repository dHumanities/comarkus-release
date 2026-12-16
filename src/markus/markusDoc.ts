import utfsUtil from './utfsUtil'
import type Passage from './passage'
import type {
  TagConfig,
  TagConfigEntry,
  DocAttributes,
  MetadataMap,
} from '@/types'

const defaultMeta: DocAttributes = {
  class: 'doc',
  markupfullname: 'false',
  markuppartialname: 'false',
  markupnianhao: 'false',
  markupofficaltitle: 'false',
  markupplacename: 'false',
  filename: 'filename.txt',
  markuptimeperiod: 'true',
  tag: '{&quot;fullName&quot;:{&quot;buttonName&quot;:&quot;&amp;#(22995);&amp;#(21517);&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#d9534f&quot;,&quot;status&quot;:&quot;&quot;},&quot;partialName&quot;:{&quot;buttonName&quot;:&quot;&amp;#(21029);&amp;#(21517);&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#f0ad4e&quot;,&quot;status&quot;:&quot;&quot;},&quot;placeName&quot;:{&quot;buttonName&quot;:&quot;&amp;#(22320);&amp;#(21517);&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#428bca&quot;,&quot;status&quot;:&quot;&quot;},&quot;officialTitle&quot;:{&quot;buttonName&quot;:&quot;&amp;#(23448);&amp;#(21517);&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#5bc0de&quot;,&quot;status&quot;:&quot;&quot;},&quot;timePeriod&quot;:{&quot;buttonName&quot;:&quot;&amp;#(26178);&amp;#(38291);&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;green&quot;,&quot;status&quot;:&quot;&quot;},&quot;comparativeus&quot;:{&quot;buttonName&quot;:&quot;comparativus&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;green&quot;,&quot;status&quot;:&quot;&quot;},&quot;dilaPerson&quot;:{&quot;buttonName&quot;:&quot;dilaPerson&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#d6616b&quot;,&quot;status&quot;:&quot;&quot;},&quot;dilaPlace&quot;:{&quot;buttonName&quot;:&quot;dilaPlace&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#6b6ecf&quot;,&quot;status&quot;:&quot;&quot;},&quot;koreanPerson&quot;:{&quot;buttonName&quot;:&quot;KPerson&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#b94a48&quot;,&quot;status&quot;:&quot;&quot;},&quot;koreanBook&quot;:{&quot;buttonName&quot;:&quot;KBook&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#428bca&quot;,&quot;status&quot;:&quot;&quot;},&quot;koreanPlace&quot;:{&quot;buttonName&quot;:&quot;KPlace&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#42ca86&quot;,&quot;status&quot;:&quot;&quot;},&quot;koreanOfficialTitle&quot;:{&quot;buttonName&quot;:&quot;KOfficialTitle&quot;,&quot;visible&quot;:true,&quot;color&quot;:&quot;#17becf&quot;,&quot;status&quot;:&quot;&quot;}}',
  metadata: {},
}

class MarkusDoc {
  _filename: string
  _passages: Passage[]
  _metadata: DocAttributes
  _rawContent?: string
  _rawfileName?: string
  _tags: TagConfig
  private _tagsChanged: boolean = false

  constructor(
    filename: string,
    passages: Passage[] = [],
    metadata: DocAttributes = defaultMeta,
    text?: string,
    rawfileName?: string
  ) {
    this._filename = filename
    this._passages = passages
    this._metadata = metadata
    this._rawContent = text
    this._rawfileName = rawfileName
    this._tags = JSON.parse(metadata.tag) as TagConfig
    const inner = (metadata.metadata ?? {}) as MetadataMap
    this._metadata.metadata = { ...inner }
  }

  get tags(): TagConfig {
    return this._tags
  }

  /** Whether a tag-type key exists in the document's tag config. */
  hasTagType(name: string): boolean {
    return Object.prototype.hasOwnProperty.call(this._tags, name)
  }

  /** Total number of `<span class="markup" type="<name>">` across passages. */
  countMarkupOfType(name: string): number {
    return this._passages.reduce(
      (acc, p) => acc + p.countMarkupByType(name),
      0
    )
  }

  /**
   * Register a new tag type. Throws if `name` is empty or already registered.
   * Updates both `_tags` and the underlying `metadata.tag` JSON so that the
   * next `toExport()` call writes the change to disk.
   */
  addTagType(name: string, config: TagConfigEntry): void {
    const trimmed = name.trim()
    if (!trimmed) throw new Error('Tag type name is required')
    if (this.hasTagType(trimmed)) {
      throw new Error(`Tag type "${trimmed}" already exists`)
    }
    this._tags = { ...this._tags, [trimmed]: { ...config } }
    this._syncTagsToMetadata()
  }

  /**
   * Remove a tag type from the config. Also unwraps every existing
   * `<span class="markup" type="<name>">` in every passage. Returns the
   * number of markup spans that were removed.
   *
   * Callers should warn the user when `countMarkupOfType(name) > 0` before
   * invoking this — the unwrap is destructive.
   */
  removeTagType(name: string): number {
    if (!this.hasTagType(name)) return 0
    const removed = this._passages.reduce(
      (acc, p) => acc + p.removeMarkupByType(name),
      0
    )
    const next = { ...this._tags }
    delete next[name]
    this._tags = next
    this._syncTagsToMetadata()
    return removed
  }

  /** Keep `metadata.tag` (string used by `toExport`) in sync with `_tags`. */
  private _syncTagsToMetadata(): void {
    this._metadata.tag = JSON.stringify(this._tags)
    this._tagsChanged = true
  }

  /**
   * Replace the entire tag config with `config` and mark the document as
   * changed. Used by external callers (e.g. system-tag sync) that compute a
   * new `TagConfig` outside the class and need to push it in.
   */
  applyTagConfig(config: TagConfig): void {
    this._tags = { ...config }
    this._syncTagsToMetadata()
  }

  get isChanged(): boolean {
    return (
      this._tagsChanged ||
      this._passages.filter((x) => x.isChanged).length > 0
    )
  }

  get filename(): string {
    return this._filename
  }

  get passages(): Passage[] {
    return this._passages
  }

  get metadata(): DocAttributes {
    return this._metadata
  }

  get text(): string | undefined {
    return this._rawContent
  }

  get rawfileName(): string | undefined {
    return this._rawfileName
  }

  toString(): string {
    const header = `<div ${Object.entries(this._metadata)
      .map(
        ([k, v]) =>
          `${k}="${(typeof v === 'string' ? v : '').replace(/"/gm, '&quot;')}"`
      )
      .join(' ')}><pre contenteditable="false">`
    return `${header}${this._passages.map((x) => x.toString()).join('\n\n')}</pre></div>`
  }

  toExport(): string {
    const tempMeta: Record<string, unknown> = { ...this._metadata }
    if (typeof tempMeta.metadata === 'object') {
      tempMeta.metadata = JSON.stringify(tempMeta.metadata)
    }
    if (typeof tempMeta.tag === 'string') {
      tempMeta.tag = utfsUtil.escapeUnicode(tempMeta.tag)
    }
    const header = `<div ${Object.entries(tempMeta)
      .map(([k, v]) => {
        const str = typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')
        return `${k}="${str.replace(/"/gm, '&quot;')}"`
      })
      .join(' ')}><pre contenteditable="false">`
    return `${header}${this._passages.map((x) => x.toExport()).join('\n\n')}</pre></div>`
  }
}

export default MarkusDoc
