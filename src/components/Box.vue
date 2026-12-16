<script setup lang="ts">
// @ts-nocheck - Vue/DnD prop types are migrated incrementally.
// Box.vue renders one markup entity as a draggable dictionary/editable node.
import { useEventListener } from '@vueuse/core'
import { useDrag } from "vue3-dnd";
import { sanitizeHtml } from '@/utils/htmlSanitizer'
// import SvgIcon from '@jamescoyle/vue-icon'
// import { mdiBookOpenBlankVariant } from '@mdi/js';
import { 
  // computed, 
  // unref, 
  ref, 
  onMounted,
  onUnmounted,
  // watch
} from "vue";

const emit = defineEmits(['setDict','updateId', 'removeTag'])
// import { toRefs } from "@vueuse/core";
// import { useFileStore } from "@/store/app.js";
// const store = useFileStore();
// import { storeToRefs } from "pinia";
// const { isDragging} = storeToRefs(store);
// const style = {
//   border: "1px dashed gray",
//   backgroundColor: "white",
//   padding: "0.5rem 1rem",
//   marginRight: "1.5rem",
//   marginBottom: "1.5rem",
//   cursor: "move",
//   float: "left",
// };

const props = defineProps(["name", "type", "isDropped", "content", "markusMarkupId", "objId", "node"]);

const [, drag] = useDrag(() => {
//   console.log(({
//   type: props.type,
//   item: { name: props.name },
//   collect: (monitor) => ({
//     opacity: monitor.isDragging() ? 0.4 : 1,
//   }),
// }))
  return ({
  type: props.type,
  item: { text: props.name, markus_id:props.markusMarkupId, id:props.objId, type:props.type },
  collect: (monitor) => ({
    opacity: monitor.isDragging() ? 0.4 : 1,
    // isDragging: monitor.isDragging(),
    // end: monitor.end
  }),
})});

const mouseover = ref(false)
const id = ref(null)
const showTextField = ref(false)
const confirmRemoveTag = ref(false)
const listener = ref(null)
// function edit(){
//   console.log('edit click')
// }
// const {end} = toRefs(collect);
// watch(
//   () => unref(end),
//   (newValue, oldValue) => {
//     console.log(newValue)
//     if (newValue) {
//       isDragging.value = false
//     }
//     // Note: `newValue` will be equal to `oldValue` here
//     // *unless* state.someObject has been replaced
//   },
//   { deep: true }
// )
onMounted(() =>{
  id.value = props.objId
})

onMounted(() => {
  listener.value = useEventListener(window, 'message', (e) => {
    if (showTextField.value) {
      id.value = e.data
      // console.log(e)
    }
  })
})
onUnmounted(() => {
  // console.log('removeListener')
  listener.value()
})
// watch(
//   () => monitor.end.value,
//   (newValue, oldValue) => {
    
//     if (!newValue) {
//       isDragging.value = false
//     }
//     // Note: `newValue` will be equal to `oldValue` here
//     // *unless* state.someObject has been replaced
//   },
//   { deep: true }
// )
// const { opacity } = toRefs(collect);
</script>
<template>
  <span
    :ref="drag"
    role="Box"
    data-testid="box"
    @click="mouseover = true"
    @mouseleave="mouseover = false"
  >
    <!-- <v-icon icon="mdi-drag" /> -->
    <span
      v-inline-html
      :obj-id="id || props.objId"
      v-html="sanitizeHtml(props.content)"
    />
    <v-dialog
      v-model="confirmRemoveTag"
      width="auto"
    >
      <v-card>
        <v-card-text>
          Are you sure you want to remove this tag?
        </v-card-text>
        <v-card-actions>
          <v-btn
            color="primary"
            @click="emit('removeTag', {'node':props.node});confirmRemoveTag = false"
          >Yes</v-btn>
          <v-btn
            color="primary"
            @click="confirmRemoveTag = false"
          >No</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <template v-if="mouseover || showTextField">
      <v-icon
        icon="mdi-book-open-blank-variant"
        size="x-small"
        @click="emit('setDict', {'searchTerm':{id:id, term:props.name}, 'dictionary':'CBDB'})"
      />
      <!-- <v-icon icon="mdi-book-open-page-variant" size="x-small" @click="emit('setDict', {'searchTerm':props.name, 'dictionary':'CBDB'})"></v-icon>  -->
      <v-icon
        icon="mdi-pencil"
        size="x-small"
        @click="showTextField = !showTextField"
      /><v-icon
        icon="mdi-delete-forever"
        size="x-small"
        @click="confirmRemoveTag = true"
      />
      <v-text-field
        v-if="showTextField"
        v-model="id"
        clearable
        variant="underlined"
        density="compact"
      />
      <v-btn
        v-if="showTextField"
        density="compact"
        variant="text"
        @click="emit('updateId',{'node':props.node, 'id':id}); showTextField =false"
      >
        Save
      </v-btn>
                        
    </template>
  </span>
</template>
