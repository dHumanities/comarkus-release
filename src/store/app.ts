import { defineStore } from 'pinia'
import { ref, toRaw } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import sysVersion from '@/assets/version.json'
import EventRule from '@/markus/eventRule'
import type {
  DnDItem,
  EventRecord,
  EventRelations,
  VersionedEvents,
} from '@/types'

/**
 * Strip the transient `pin` flag from every item in a relation set.
 * Called whenever relations are persisted as an event.
 */
function stripPinFlags(relations: EventRelations): EventRelations {
  const cleaned: EventRelations = {}
  for (const [key, items] of Object.entries(relations)) {
    if (Array.isArray(items)) {
      cleaned[key] = items.map((item) => {
        const rest = { ...item }
        delete rest.pin
        return rest as DnDItem
      })
    }
  }
  return cleaned
}

/** Build a persistable EventRecord from the current working relations. */
function toEventRecord(relations: EventRelations, id?: string): EventRecord {
  const cleaned = stripPinFlags(toRaw(relations))
  return { ...cleaned, id: id ?? uuidv4() } as EventRecord
}

export const useFileStore = defineStore('app', () => {
  const files = ref<File[]>([])
  const selectedNodes = ref<HTMLElement[]>([])
  const selectedTexts = ref<string[]>([])
  const eventRules = ref<EventRule[]>([])
  const showTagNameInText = ref(false)
  const showTagIdInText = ref(false)
  const relations = ref<EventRelations>({})
  const events = ref<VersionedEvents>({
    version: sysVersion.schema,
    value: [],
  })

  /** Remove a persisted event and clear the current relation draft. */
  function delEvent(index: number) {
    events.value.value.splice(index, 1)
    relations.value = {}
  }

  /** Replace an event while preserving its stable event ID. */
  function updateEvent(index: number) {
    const existing = events.value.value[index]
    const existingId =
      existing && typeof existing.id === 'string' ? existing.id : undefined
    events.value.value[index] = toEventRecord(relations.value, existingId)
    relations.value = {}
  }

  /** Persist a new event and retain only pinned relation entries for the next draft. */
  function addEvent() {
    events.value.value.push(toEventRecord(relations.value))

    // Keep only pinned items in the working relation set so they carry over.
    for (const key of Object.keys(relations.value)) {
      relations.value[key] = relations.value[key].filter((x) => x.pin)
    }
  }

  return {
    files,
    selectedNodes,
    selectedTexts,
    showTagNameInText,
    showTagIdInText,
    eventRules,
    relations,
    addEvent,
    events,
    updateEvent,
    delEvent,
  }
})
