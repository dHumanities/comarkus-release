/**
 * Domain types for the X-MARKUS / COMARKUS annotation tool.
 */

// ---- Tag config (the "tag" attribute on <div class="doc">) -----------------
export interface TagConfigEntry {
  buttonName: string
  visible: boolean
  color: string
  status: string
}

export type TagConfig = Record<string, TagConfigEntry>

// ---- Document metadata stored on the wrapper <div> -------------------------
export interface MetadataItemValue {
  id: string
  value: string
  type: string
}

export type MetadataMap = Record<string, MetadataItemValue[] | MetadataItemValue>

export interface DocAttributes {
  class?: string
  filename?: string
  tag: string
  metadata?: MetadataMap | string
  markupfullname?: string
  markuppartialname?: string
  markupnianhao?: string
  markupofficaltitle?: string
  markupofficialtitle?: string
  markupplacename?: string
  markuptimeperiod?: string
  [key: string]: string | MetadataMap | undefined
}

// ---- Event-rule schema -----------------------------------------------------
export interface XMarkusIdRewrite {
  pattern?: string
  flags?: string
  replacement?: string
}

export type AllowDataTypes = string[] | Record<string, string[]>

export interface EventRuleConfig {
  id: string
  displayName?: string
  description?: string
  isMultiple?: boolean
  isOptional?: boolean
  allowTagTypes?: string[]
  allowDataTypes?: AllowDataTypes
  dataTypeDescription?: string
  nestedSchema?: EventRuleConfig[]
  xmarkusIdRewrite?: XMarkusIdRewrite[] | null
}

// ---- Drag-and-drop payload -------------------------------------------------
/**
 * Payload produced by a drag source. The `pin` flag is transient UI state
 * and MUST be stripped before persisting an event (see store/app.ts).
 */
export interface DnDItem {
  text: string
  markus_id: string
  id: string
  type: string
  pin?: boolean
}

/** Runtime type guard for drop payloads coming from vue3-dnd. */
export function isDnDItem(value: unknown): value is DnDItem {
  if (typeof value !== 'object' || value === null) return false
  const o = value as Record<string, unknown>
  return (
    typeof o.text === 'string' &&
    typeof o.markus_id === 'string' &&
    typeof o.id === 'string' &&
    typeof o.type === 'string'
  )
}

// ---- Stored events ---------------------------------------------------------
/** Working relation set — keyed by event-rule id. */
export type EventRelations = Record<string, DnDItem[]>

/**
 * A persisted event: relations keyed by rule id, plus a stable `id`.
 * Note: `id` shares the key namespace but holds a string, so the value is a
 * union; consumers should narrow via `Array.isArray()`.
 */
export type EventRecord = { id: string } & {
  [ruleId: string]: DnDItem[] | string
}

export interface VersionedEvents {
  version: string
  value: EventRecord[]
}
