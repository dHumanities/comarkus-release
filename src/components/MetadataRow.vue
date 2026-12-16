<script setup lang="ts">
// @ts-nocheck - Metadata prop types are migrated incrementally.
// MetadataRow.vue manages a document metadata field and its repeated value items.
import MetadataItem from "@/components/MetadataItem.vue"
// import { toRefs } from "@vueuse/core";
// import { computed, unref, ref, watch, toRaw, onMounted } from "vue";
const props = defineProps([
  "metadata","allowTagTypes", "order"
]);

const emit = defineEmits(['update' , 'remove'])

import {
  // computed,
  // unref,
  ref,
  // watch,
  onMounted,
  // mergeProps,
} from "vue";

const key = ref("")
const values = ref([])

onMounted(() => {
    key.value = props.metadata[0]
    values.value = [props.metadata[1]].flat()
})

function remove(index) {
  // console.log(index)
  values.value.splice(index,1)
  // if (values.value.length === 0) {
  //   values.value.push({id:"", text:"", type:""})
  // }
}

function add(){
  values.value.push({id:"", value:"", type:""})
}

function update(obj){
  // console.log(obj)
  values.value[obj.order] = {...obj.obj}
  emit('update', {obj:[key.value, values.value], order:props.order})
}

function removeMetadata(){
  emit('remove', {order:props.order})
}
</script>
<template>
  <v-row
    class="pb-0"
    align="center"
  >
    <v-col
      cols="11"
      class="pb-0"
    >
      <v-text-field
        v-model="key"
        density="compact"
        variant="underlined"
        clearable
        label="Metadata field name"
      />
    </v-col>
    <v-col
      cols="1"
      class="pa-0"
    >
      <v-icon
        icon="mdi-delete-circle"
        @click="removeMetadata"
      />
    </v-col>       
    <v-col cols="12">
      <v-row
        v-for="(value, i) in values"
        :key="`${JSON.stringify(value)}-${i}`"
        align="center"
        class="pt-0 pb-0"
      >
        <v-col
          cols="11"
          pt-0
          pb-0
        >
          <MetadataItem
            :allow-tag-types="props.allowTagTypes"
            :metadata="value"
            :order="i"
            @update="update"
          />
        </v-col>
        <v-col
          cols="1"
          class="pl-0 pt-0 pb-0"
        >
          <v-icon
            icon="mdi-delete"
            @click="remove(i)"
          />
        </v-col>
      </v-row>
    </v-col>
    <v-col
      cols="12"
      class="pt-0"
    >
      <v-btn
        block
        density="compact"
        variant="outlined"
      >
        <v-icon
          icon="mdi-plus"
          @click="add"
        />
      </v-btn>
    </v-col>      
  </v-row>
</template>