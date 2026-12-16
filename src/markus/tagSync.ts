import type { TagConfig, TagConfigEntry } from '@/types'

/** Result of a merge operation — flags which sides were mutated. */
export interface MergeResult {
  /** The document's tag config was changed (system color overwrote a doc color,
   *  or a system-only tag was registered in the doc). Save the HTML file. */
  docChanged: boolean
  /** The system tag config was changed (doc had a tag unknown to the system).
   *  Save tag-config.json. */
  systemChanged: boolean
}

/**
 * Merge a document's `TagConfig` against the workspace-level system tag
 * config, applying three rules:
 *
 * 1. **Tag in both, colors differ** → system color wins; doc entry is patched.
 * 2. **Tag in doc only** → add it to `systemTags` (doc is the authority for
 *    new tags it introduces).
 * 3. **Tag in system only** → register it in the doc with `visible: false` so
 *    the toolbar stays uncluttered but the type is available for future use.
 *
 * Both `docTags` and `systemTags` are mutated in place; the returned
 * `MergeResult` flags which side changed so the caller knows what to persist.
 *
 * This function is **pure with respect to MarkusDoc** — it operates on plain
 * `TagConfig` objects so it can be unit-tested without loading a full document.
 */
export function mergeTagsOnLoad(
  docTags: TagConfig,
  systemTags: TagConfig
): MergeResult {
  let docChanged = false
  let systemChanged = false

  const allNames = new Set([...Object.keys(docTags), ...Object.keys(systemTags)])

  for (const name of allNames) {
    const inDoc = Object.prototype.hasOwnProperty.call(docTags, name)
    const inSystem = Object.prototype.hasOwnProperty.call(systemTags, name)

    if (inDoc && inSystem) {
      // Rule 1: system color wins when they differ.
      if (docTags[name].color !== systemTags[name].color) {
        docTags[name] = { ...docTags[name], color: systemTags[name].color }
        docChanged = true
      }
    } else if (inDoc && !inSystem) {
      // Rule 2: doc introduces a tag unknown to the system → propagate up.
      systemTags[name] = { ...docTags[name] } as TagConfigEntry
      systemChanged = true
    } else if (!inDoc && inSystem) {
      // Rule 3: system has a tag the doc doesn't know about → register in doc
      // with visible:false so the markup button doesn't appear until the user
      // explicitly enables it.
      docTags[name] = { ...systemTags[name], visible: false } as TagConfigEntry
      docChanged = true
    }
  }

  return { docChanged, systemChanged }
}
