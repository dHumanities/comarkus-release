<script setup lang="ts">
// @ts-nocheck - Metadata and DnD types are migrated incrementally.
// MetadataItem.vue renders and edits one metadata value in the event builder.
import { useDrop } from "vue3-dnd";
import { useDragDrop } from '@/composables/useDragDrop'
const props = defineProps([
    "metadata", "allowTagTypes", "order"
]);

const emit = defineEmits(['update'])
// import { toRefs } from "@vueuse/core";
import {
  // computed,
  // unref,
  ref,
  watch,
  onMounted,
  // mergeProps,
} from "vue";

const value = ref({id:"", value:"", text:""})

onMounted(() => {
    value.value = props.metadata
})


watch(
  () => value,
  () => {
    // console.log(JSON.stringify(newValue.value), JSON.stringify(oldValue.value),JSON.stringify(newValue.value) != JSON.stringify(oldValue.value));
    // if (JSON.stringify(newValue.value) != JSON.stringify(oldValue.value)) {
      emit('update', {obj:value.value, order:props.order})
    // }    
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
  { deep: true }
);


const { safeHandleDrop } = useDragDrop()

const [, drop] = useDrop({
    accept: props.allowTagTypes,
    drop: function (_item, monitor) {
        const isOverCurrent = monitor.isOver({ shallow: true })
        if (!isOverCurrent) return
        const safe = safeHandleDrop(_item)
        if (!safe) return
        value.value = { id: safe.id, value: safe.text, type: safe.type }
    },
    collect: (monitor) => ({
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
        getItem: monitor.getItem(),
        isOverCurrent: monitor.isOver({ shallow: true }),
    }),
});
// const {
//     canDrop,
//     // isOverCurrent,
//     // getItem
//     // isOver
// } = toRefs(collect);
// const isActive = computed(() => unref(canDrop));
</script>
<template>
  <div
    :ref="drop"
    style="width:100%"
  >
    <v-row class="pt-0 pb-0">
      <v-col
        cols="4"
        class="pt-0 pb-0"
      >
        <v-text-field
          v-model="value.id"
          density="compact"
          variant="underlined"
          clearable
          label="ID"
        />
      </v-col>
      <v-col
        cols="4"
        class="pt-0 pb-0"
      >
        <v-text-field
          v-model="value.value"
          density="compact"
          variant="underlined"
          clearable
          label="Value"
        />
      </v-col>
      <v-col
        cols="4"
        class="pt-0 pb-0"
      >
        <v-text-field
          v-model="value.type"
          density="compact"
          variant="underlined"
          clearable
          label="type"
        />
      </v-col>
    </v-row>
  </div>
</template>