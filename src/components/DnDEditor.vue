<script setup lang="ts">
// @ts-nocheck - DnD payload types are migrated incrementally.
// DnDEditor.vue builds the recursive event metadata grid and persists row changes.

import MetadataRow from "./MetadataRow.vue";
import {debounce} from "@/assets/utils"
import {
  //  computed, unref, 
   ref,
    // watch, toRaw, 
    onMounted } from "vue";
const model = defineModel()

const props = defineProps(["allowTagTypes"]);
const emit = defineEmits(['saveMetadata'])
const metadataRow = ref([])

const result = ref("")

// function performSearch(query) {
//     console.log(`Searching for: ${query}`);
// }

const submit = function(action) {
  // console.log(action)
  emit(action)
}
const debouncedEmit = debounce(submit, 500);


onMounted(() => {
  metadataRow.value = Object.entries(model.value)
  metadataRow.value.forEach(x => {
    x[1] = [x[1]].flat()
  })
})

function add(){
  metadataRow.value.unshift(['',[{id:'', value:'', type:""}]])
}

function update(obj) {
  console.log(obj)

  metadataRow.value[obj.order] = [obj.obj[0],[...obj.obj[1].map(x => {
    const _o = {id:x.id, value:x.value, type:x.type}
    return _o
  })]]
  console.log(metadataRow.value)
  result.value = metadataRow.value.reduce((acc, x) => {
    acc[x[0]] = acc[x[0]] || []
    acc[x[0]] = Array.from(new Set([...acc[x[0]], ...x[1]])).filter(x => x)
    return acc
  },{})
  model.value = {...result.value}

  debouncedEmit("saveMetadata")
  // model.value = metadataRow.value.reduce((acc, x) => {
  //   acc[x[0]] = acc[x[0]] || []
  //   acc[x[0]] = Array.from(new Set([...acc[x[0]], ...x[1]])).filter(x => x)
  //   return acc
  // },{})
}

function remove(obj) {
  metadataRow.value.splice(obj.order,1)
  result.value = metadataRow.value.reduce((acc, x) => {
    if (x[0]) acc[x[0]] = [x[1]].flat().filter(Boolean)
    return acc
  }, {})
  model.value = {...result.value}
  debouncedEmit("saveMetadata")
}
</script>
<template>
  <!-- <span :key="`${JSON.stringify(result)}`">{{result  }}</span>
  <br/>
  <span :key="`${JSON.stringify(model)}`">{{model  }}</span>
  <br/>
  <span :key="`${JSON.stringify(metadataRow)}`">{{metadataRow  }}</span> -->
  <v-btn
    block
    density="compact"
    variant="outlined"
    @click="add"
  >
    <v-icon icon="mdi-plus-circle" />
  </v-btn>
  <div
    v-for="(metadata,i) in metadataRow"
    :key="`${metadata[0]}-${i}`"
    class="pt-4"
  >
    <MetadataRow
      :metadata="metadata"
      :allow-tag-types="props.allowTagTypes"
      :order="i"
      @remove="remove"
      @update="update"
    />
    <hr class="mt-4 mb-4">
    <!-- {{model[key].id  }} {{model[key].value  }} {{model[key].type  }} -->
  </div>
</template>