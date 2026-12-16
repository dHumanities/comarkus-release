<script setup lang="ts">
// @ts-nocheck - DnD and deep-ref types are migrated incrementally.
// ElementContainer.vue manages drag targets and pinned relation entries for one event rule.
import { deepUnref } from 'vue-deepunref'
import utfsUtil from '../markus/utfsUtil.js'
// import { NativeTypes } from 'react-dnd-html5-backend'
import DustBin from "./DustBin.vue";
import { useDragDrop } from '@/composables/useDragDrop'
// import Box from "./Box.vue";
// import { ItemTypes } from "./ItemTypes.js";
import { ref, onMounted, 
  // toRaw, 
  watch } from "vue";
// import regex from '../../../uuid/dist/regex.js';
const props = defineProps(["rule", "modelValue", "editEventIndex"]);

// defineEmits(['update:modelValue'])
const emit = defineEmits(['update:modelValue', 'addEvent', 'updateEvent', 'cancelEvent', 'delEvent'])

onMounted(() => {
  // console.log([...props.modelValue].length )
  // relations.value  = [...props.modelValue].length > 0 ?  [...props.modelValue] : [...new Array([...props.rule].length)].map(() => [])
})

const isReadyToGenEvent = ref(false)
const deleteDialog=ref(false)

// const relations = ref(new Array(props.rule.length).map(() => []));

function handleRemove(id, item)  {
  console.log("handleRemove", id, item)
  // const rule = props.rule.filter(r => r.id == id)[0] || null
  let tempObjects = {...props.modelValue}

  tempObjects[id] = tempObjects[id].filter(x => x.markus_id != item.markus_id)
  console.log(tempObjects)
  checkIsReadyToGenEvent(tempObjects)
  emit('update:modelValue', tempObjects)
  // relations.value[index] = [...toRaw(relations.value)[index]].filter(x => x.markus_id != item.markus_id)
}

function handleTogglePin(id, item)  {
  console.log("handleTogglePin", id, item)
  // const rule = props.rule.filter(r => r.id == id)[0] || null
  let tempObjects = {...props.modelValue}

  tempObjects[id].forEach(x => {
    if (x.markus_id == item.markus_id) {
      console.log(x.pin,  !x.pin)
      x.pin = !x.pin
    } 
  });
  console.log(tempObjects)
  emit('update:modelValue', tempObjects)
  // relations.value[index] = [...toRaw(relations.value)[index]].filter(x => x.markus_id != item.markus_id)
}

watch(
  () => props.modelValue,
  (newValue) => {
    console.log(newValue)
    checkIsReadyToGenEvent({...newValue })
    // eventRules.value = eventRulesSetting.value.map(x => new EventRule(x))
  },{ deep: true }
)

const checkIsReadyToGenEvent = function(tempObjects){
  const rules = props.rule.filter(r => !r.isOptional).map(x => x.id)
  
  const values = rules.map(rule => tempObjects[rule]).reduce((acc, x) => {
    console.log(x)
    return acc && x !== undefined && x.length > 0
  }, true)
  isReadyToGenEvent.value = values
  console.log(rules, values)
}

const { safeHandleDrop } = useDragDrop()

const handleDrop = (id, item) => {
  const rule = deepUnref(props.rule.filter(r => r.id == id)[0]) || null
  if (!rule) return

  // For payloads that come from a drag source (have `markus_id`), validate &
  // apply `xmarkusIdRewrite` via the shared composable. Re-dropped existing
  // items (no `markus_id`) keep their fields as-is.
  let obj
  if ('markus_id' in item) {
    const safe = safeHandleDrop(item, rule)
    if (!safe) return
    // Preserve legacy unicode-encoded id behavior for fresh drops without rewrites
    if (!(rule.xmarkusIdRewrite && rule.xmarkusIdRewrite.length > 0)) {
      safe.id = utfsUtil.toUnicode(safe.id || '')
    }
    obj = safe
  } else {
    obj = { ...item }
  }

  let tempObjects = {...props.modelValue}
  if (rule.isMultiple) {
    tempObjects[id] = [...new Map([...(tempObjects[id] || []), obj].map((o, index) => [o.markus_id || index, o])).values()]
  } else {
    tempObjects[id] = [obj]
  }
  checkIsReadyToGenEvent(tempObjects)
  emit('update:modelValue', tempObjects)
};
</script>

<template>
  <div>
    <div :style="{ overflow: 'hidden', clear: 'both' }">
      <!-- {{ props.relations }} -->
      <DustBin
        v-for="(item) in props.rule"
        :key="item.id"
        :rule="item"
        :accept="item.allowTagTypes"
        :last-dropped-item="props.modelValue[item.id] || []"
        :show-pin="props.editEventIndex == -1"
        class="pb-1"
        :nested="true"
        @drop="handleDrop(item.id, $event)"
        @remove="handleRemove(item.id, $event)"
        @toggle-pin="handleTogglePin(item.id, $event)"
      />
    </div>
  </div>
  <!-- {{ isReadyToGenEvent }} -->  
  <v-btn
    v-if="props.editEventIndex == -1"
    density="compact"
    :disabled="!isReadyToGenEvent"
    @click="emit('addEvent')"
  >
    Add
  </v-btn>
  <v-btn
    v-if="props.editEventIndex != -1"
    density="compact"
    :disabled="!isReadyToGenEvent"
    @click="emit('updateEvent')"
  >
    Update
  </v-btn>
  <v-btn
    v-if="props.editEventIndex != -1"
    density="compact"
    :disabled="!isReadyToGenEvent"
    @click="emit('cancelEvent')"
  >
    Cancel
  </v-btn>
  <v-dialog
    v-if="props.editEventIndex != -1"
    v-model="deleteDialog"
    width="auto"
  >
    <template #activator>
      <v-btn
        density="compact"
        :disabled="!isReadyToGenEvent"
        @click="deleteDialog = true"
      >
        Delete
      </v-btn>       
    </template>
    <v-card>
      <v-card-title>Delete</v-card-title>
      <v-divider />
      <v-card-text style="height: 300px;">
        You are going to remove a record. 
      </v-card-text>
      <v-divider />
      <v-card-actions>
        <v-btn
          color="blue-darken-1"
          variant="text"
          @click="emit('delEvent')"
        >
          Confirm
        </v-btn>
        <v-btn
          color="blue-darken-1"
          variant="text"
          @click="deleteDialog = false"
        >
          Cancel
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
