<script setup lang="ts">
// TagTypeManager.vue manages document tag types and their workspace-level configuration.
import { computed, ref, watch } from 'vue'
import type MarkusDoc from '@/markus/markusDoc'
import type { TagConfig, TagConfigEntry } from '@/types'

interface Props {
  modelValue: boolean
  markusDoc: MarkusDoc | null
  systemTags?: TagConfig
}
const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'update:modelValue', open: boolean): void
  (e: 'modified'): void
  (e: 'systemTagsChanged', tags: TagConfig): void
}>()

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v),
})

interface RowView {
  name: string
  buttonName: string
  color: string
  visible: boolean
  count: number
}

const rows = ref<RowView[]>([])
const newRow = ref<{ name: string; buttonName: string; color: string }>({
  name: '',
  buttonName: '',
  color: '#1976d2',
})
const errorMsg = ref('')

// Confirmation dialog state for destructive remove.
const confirmTarget = ref<RowView | null>(null)

function refreshRows() {
  if (!props.markusDoc) {
    rows.value = []
    return
  }
  const tags = props.markusDoc.tags
  rows.value = Object.entries(tags).map(([name, cfg]) => ({
    name,
    buttonName: cfg.buttonName ?? name,
    color: cfg.color ?? '#888',
    visible: cfg.visible ?? true,
    count: props.markusDoc!.countMarkupOfType(name),
  }))
}

watch(
  () => [props.modelValue, props.markusDoc],
  () => {
    if (props.modelValue) {
      errorMsg.value = ''
      refreshRows()
    }
  },
  { immediate: true }
)

function addTag() {
  errorMsg.value = ''
  if (!props.markusDoc) return
  const name = newRow.value.name.trim()
  if (!name) {
    errorMsg.value = 'Name is required'
    return
  }
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(name)) {
    errorMsg.value =
      'Name must start with a letter and contain only letters, digits, or underscore'
    return
  }
  const cfg: TagConfigEntry = {
    buttonName: newRow.value.buttonName.trim() || name,
    color: newRow.value.color || '#888',
    visible: true,
    status: '',
  }
  try {
    props.markusDoc.addTagType(name, cfg)
  } catch (err) {
    errorMsg.value = (err as Error).message
    return
  }
  // Propagate the new tag to the workspace-level system config.
  if (props.systemTags) {
    emit('systemTagsChanged', {
      ...props.systemTags,
      [name]: { ...cfg },
    })
  }
  newRow.value = { name: '', buttonName: '', color: '#1976d2' }
  refreshRows()
  emit('modified')
}

function requestRemove(row: RowView) {
  if (row.count === 0) {
    doRemove(row)
  } else {
    confirmTarget.value = row
  }
}

function doRemove(row: RowView) {
  if (!props.markusDoc) return
  props.markusDoc.removeTagType(row.name)
  confirmTarget.value = null
  refreshRows()
  emit('modified')
}
</script>

<template>
  <v-dialog
    v-model="open"
    max-width="640"
  >
    <v-card>
      <v-toolbar
        density="compact"
        color=""
      >
        <v-toolbar-title>Manage tag types</v-toolbar-title>
        <v-spacer />
        <v-btn
          icon
          @click="open = false"
        >
          <v-icon>mdi-close</v-icon>
        </v-btn>
      </v-toolbar>

      <v-card-text>
        <v-alert
          v-if="!markusDoc"
          type="info"
          density="compact"
          variant="tonal"
        >
          Open a document first.
        </v-alert>

        <template v-else>
          <v-table density="compact">
            <thead>
              <tr>
                <th style="width: 32px" />
                <th>Name (key)</th>
                <th>Button name</th>
                <th style="width: 80px">
                  In doc
                </th>
                <th style="width: 48px" />
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in rows"
                :key="row.name"
              >
                <td>
                  <span
                    :style="{
                      display: 'inline-block',
                      width: '16px',
                      height: '16px',
                      borderRadius: '3px',
                      background: row.color,
                      border: '1px solid #ccc',
                    }"
                  />
                </td>
                <td><code>{{ row.name }}</code></td>
                <td>{{ row.buttonName }}</td>
                <td>
                  <v-chip
                    size="x-small"
                    :color="row.count > 0 ? 'warning' : undefined"
                  >
                    {{ row.count }}
                  </v-chip>
                </td>
                <td>
                  <v-btn
                    icon="mdi-delete"
                    size="x-small"
                    variant="text"
                    @click="requestRemove(row)"
                  />
                </td>
              </tr>
              <tr v-if="rows.length === 0">
                <td
                  colspan="5"
                  class="text-center text-grey"
                >
                  No tag types defined.
                </td>
              </tr>
            </tbody>
          </v-table>

          <v-divider class="my-3" />

          <div class="text-subtitle-2 mb-2">
            Add new tag type
          </div>
          <v-row dense>
            <v-col cols="4">
              <v-text-field
                v-model="newRow.name"
                density="compact"
                variant="outlined"
                label="Name (key)"
                hide-details
              />
            </v-col>
            <v-col cols="4">
              <v-text-field
                v-model="newRow.buttonName"
                density="compact"
                variant="outlined"
                label="Button name"
                hide-details
              />
            </v-col>
            <v-col cols="3">
              <v-text-field
                v-model="newRow.color"
                density="compact"
                variant="outlined"
                label="Color"
                type="color"
                hide-details
              />
            </v-col>
            <v-col
              cols="1"
              class="d-flex align-center"
            >
              <v-btn
                icon="mdi-plus"
                size="small"
                color="primary"
                @click="addTag"
              />
            </v-col>
          </v-row>
          <v-alert
            v-if="errorMsg"
            type="error"
            density="compact"
            variant="tonal"
            class="mt-2"
          >
            {{ errorMsg }}
          </v-alert>
        </template>
      </v-card-text>
    </v-card>

    <!-- Destructive confirmation -->
    <v-dialog
      :model-value="confirmTarget !== null"
      max-width="480"
      @update:model-value="(v: boolean) => { if (!v) confirmTarget = null }"
    >
      <v-card v-if="confirmTarget">
        <v-card-title class="text-warning">
          <v-icon class="mr-2">
            mdi-alert
          </v-icon>Remove tag type?
        </v-card-title>
        <v-card-text>
          Removing
          <code>{{ confirmTarget.name }}</code>
          will <strong>permanently unwrap {{ confirmTarget.count }}
            existing markup span<span v-if="confirmTarget.count > 1">s</span></strong>
          in this document. The annotated text will remain, but the entity
          tagging will be lost.
          <br><br>
          This action cannot be undone from the UI.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn
            variant="text"
            @click="confirmTarget = null"
          >
            Cancel
          </v-btn>
          <v-btn
            color="error"
            variant="flat"
            @click="doRemove(confirmTarget)"
          >
            Remove
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </v-dialog>
</template>
