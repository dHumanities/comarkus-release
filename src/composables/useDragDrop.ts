import type EventRule from '@/markus/eventRule'
import { isDnDItem, type DnDItem } from '@/types'

/**
 * Drag-and-drop helpers for the event-builder UI.
 *
 * `vue3-dnd` passes the drag-source payload as `unknown` to drop handlers.
 * Centralizing validation + `xmarkusIdRewrite` application here keeps drop
 * targets ([components/ElementContainer.vue], [components/MetadataItem.vue])
 * free from boilerplate and runtime surprises.
 */
export function useDragDrop() {
  /**
   * Validate an incoming drop payload and (optionally) rewrite its id
   * according to the rule's `xmarkusIdRewrite` patterns.
   *
   * Returns a fresh `DnDItem` with `pin: false`, or `null` if the payload
   * is malformed (callers should ignore the drop).
   */
  function safeHandleDrop(item: unknown, rule?: EventRule): DnDItem | null {
    if (!isDnDItem(item)) {
      console.error('useDragDrop: invalid drop payload', item)
      return null
    }

    const next: DnDItem = {
      text: item.text,
      markus_id: item.markus_id,
      id: item.id,
      type: item.type,
      pin: false,
    }

    const rewrites = rule?.xmarkusIdRewrite
    if (Array.isArray(rewrites) && rewrites.length > 0) {
      next.id = rewrites.reduce((acc, rewrite) => {
        if (!rewrite.pattern) return acc
        try {
          const re = new RegExp(rewrite.pattern, rewrite.flags ?? '')
          return acc.replace(re, rewrite.replacement ?? '')
        } catch (err) {
          console.warn('useDragDrop: invalid xmarkusIdRewrite regex', rewrite, err)
          return acc
        }
      }, next.id)
    }

    return next
  }

  return { safeHandleDrop, isDnDItem }
}
