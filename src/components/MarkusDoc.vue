<!-- eslint-disable vue/no-v-for-template-key-on-child -->
<script setup lang="ts">
// @ts-nocheck - Document model and DnD types are migrated incrementally.
import Passage from "@/components/Passage.vue";
import Hint from "@/components/Hint.vue";
// import parse from "@/markus/markusParser.js";
import { ref, watch, onMounted, 
  // onUnmounted, 
  computed
  , toRaw
} from "vue";
// import ContextMenu from "@imengyu/vue3-context-menu";
import { storeToRefs } from "pinia";
import { useFileStore } from "@/store/app.js";

import Box from "@/components/Box.vue";
const emit = defineEmits(['openMetadataEdit', 'setDict' , 'modified'])

const markusObj = ref(null);
// const tempSelectedNodes = ref([]);
// const tempSelectedTexts = ref([]);
const tempRelation = ref({});
const dump = ref(null);
const markusTagTypes = ref([])
// import { getCurrentInstance } from "vue";
// function sampleFn() {
//   let selection = document.getSelection();
//   let range = selection.getRangeAt(0);
//   tempSelectedTexts.value = [range.cloneContents()];
//   tempSelectedNodes.value =
//     tempSelectedTexts.value[0].querySelectorAll(".markup");
// }
// const hint = ref(null);
const store = useFileStore();
const { selectedNodes, selectedTexts, showTagNameInText, eventRules, showTagIdInText } =
  storeToRefs(store);

const props = defineProps(["markusFile", "schemaTagsTypes"]);
// const markusDoc = ref("");

let dialog = ref(false);
// let notifications = ref(false);
let sound = ref(true);
let widgets = ref(false);

const metadata = ref([]);

// watch(props.text, async (newText) => {
//   markusDoc.value = parse(newText);
// });
watch(
  () => props.markusFile,
  (newValue) => {
    // console.log("props.markusFile" + newValue);
    markusObj.value = newValue;
    getMetaData()
    console.log('markusFile updated', newValue);
    // markusDoc.value = newValue;
  },{ deep: true }
);

watch(
  () => markusObj,
  (newValue) => {
    console.log('markusObj', newValue);
    // markusDoc.value = newValue;
  },{ deep: true }
);

onMounted(() => {
  markusObj.value = props.markusFile;
  // document.addEventListener("selectionchange", sampleFn);
});

// onUnmounted(() => document.removeEventListener("selectionchange", sampleFn));

onMounted(() => {
  getMetaData()
  // console.log(dialog);
});

watch(selectedTexts, () => {
  // console.log(selectedTexts.value, selectedNodes.value, hint.value);
});

function getMetaData() {
  // console.log(Object.values(toRaw(markusObj.value)?.metadata?.metadata || {}))
  metadata.value = []
  markusTagTypes.value = Object.keys(markusObj.value.tags)
  console.log(markusTagTypes.value)

    try {
      metadata.value = Object.values(toRaw(markusObj.value).metadata.metadata)
        .map(x => [x]).flat().flat().filter(x => x && `${x.id}`.length > 0 )} catch {
          metadata.value = []
        }
  console.log('getMetaData', Object.values(toRaw(markusObj.value)?.metadata?.metadata || {})
        .map(x => [x]).flat().flat(), metadata)
  // return metadata
}
function clicked(){
  console.log("markusDoc");emit('setDict', {'searchTerm':'8008', 'dictionary': 'CBDB'})
}

const allowTagTypes = computed(() => [...markusTagTypes.value, ...props.schemaTagsTypes].flat().filter((x,i, arr) => arr.indexOf(x) === i).sort())

//   //prevent the browser's default menu
//   e.preventDefault();
//   //show our menu
//   // console.log(this);
//   ContextMenu.showContextMenu({
//     x: e.x,
//     y: e.y,
//     items: [
//       {
//         label: "Add relation",
//         onClick: () => {
//           dialog.value = true;
//           selectedNodes.value = [
//             ...selectedNodes.value,
//             ...tempSelectedNodes.value,
//           ];
//           dump.value.innerHTML = "";
//           dump.value.appendChild(tempSelectedTexts.value[0]);
//           // console.log(selectedNodes.value);
//           selectedTexts.value.push(dump.value.innerHTML);
//         },
//       },
//       {
//         label: "A submenu",
//         children: [{ label: "Item1" }, { label: "Item2" }, { label: "Item3" }],
//       },
//     ],
//   });
// }
// function dummy(obj) {
//   console.log(obj);
// }
// defineExpose({ hint });
</script>
<template>
  <span>{{ markusObj?.rawfileName }}</span>
  <span>
    <!-- {{ markusObj.passages }} -->
    <!-- <pre
      id="markusDoc"
      class="markusDoc"
      v-html="markusDoc"
      @contextmenu="onContextMenu($event)"
    ></pre>
 -->
    <div
      ref="dump"
      style="display: none"
    />
    <pre
      id="markusDoc"
      class="markusDoc"
    ><div class="doc"><pre
      contenteditable="false"
      style="white-space: pre-line"
    >
      
      <span
v-if="markusObj != null && metadata.length > 0"
id="metadata"
type="passage" 
        @click="clicked();emit('openMetadataEdit')"
>Metadata <v-icon>mdi-table</v-icon>: <template
v-for="(_metadata) in metadata"
:key="JSON.stringify(_metadata)"
><Box
        v-if="`${_metadata.id}`.length > 0"
        name="innerText"
        :class="`passage ${showTagNameInText ? 'showTags' : ''} ${showTagIdInText ? 'showId' : ''}`"
        :type="_metadata.type || 'action'"
        :is-dropped="false"
        :content="`<span class='markup manual unsolved ${_metadata.type || 'action'} ' type='${_metadata.type || 'action'}' ${_metadata.type || 'action'}_id='${_metadata.id}' data-markus-markup-id=''>${_metadata.value}</span>`"
        markus-markup-id="no-markup-id"
        :obj-id="_metadata.id"
      /> </template></span>
      <template v-if="markusObj != null">
        <template
v-for="(passage,i) in markusObj.passages"
:key="`passage_${i}`"
>
          <!-- <template
          v-inline-html
          v-html="passage.toString()"
          ></template> -->
          <!-- {{passage.toString()}} -->
          <!-- {{ allowTagTypes  }} -->
          <Passage
:passage="passage"
:show-tags="showTagNameInText"
:show-id="showTagIdInText"
:allow-tag-types="allowTagTypes"
@set-dict="function(obj){emit('setDict',obj)}"
@modified="emit('modified')"
/>
        </template>
        </template>
        </pre>
      </div>
    </pre>

    <v-dialog
      v-model="dialog"
      fullscreen
      :scrim="false"
      transition="dialog-bottom-transition"
    >
      <!-- <template v-slot:activator="{ props }">
        <v-btn color="primary" dark v-bind="props"> Open Dialog </v-btn>
      </template> -->
      <v-card>
        <v-toolbar
          dark
          color="primary"
          density="compact"
        >
          <v-btn
            icon
            dark
            @click="dialog = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
          <v-toolbar-title>Settings</v-toolbar-title>
          <v-spacer />
          <v-toolbar-items>
            <v-btn
              variant="text"
              @click="dialog = false"
            > Save </v-btn>
          </v-toolbar-items>
        </v-toolbar>
        <!-- <v-list lines="two" subheader>
          <v-list-subheader>User Controls</v-list-subheader>
          <v-list-item v-for="(n, i) in selectedNodes" :key="i" link>
            <v-list-item-title
              >{{ n.getAttribute("type") }} -
              {{ n.innerText }}</v-list-item-title
            >
          </v-list-item>
        </v-list> -->
        <!-- <keepAlive> -->
        <!-- {{ selectedTexts }} -->

        <template
          v-for="selectedText in selectedTexts"
          :key="selectedText"
        >
          <Hint :selected-text="selectedText" />
        </template>
        <!-- </keepAlive> -->
        <!-- {{ selectedTexts }} -->
        <v-divider />
        {{ tempRelation }}
        <template
          v-for="rule in eventRules"
          :key="rule.id"
        >
          <v-card-text>
            <span class="subheading">{{ rule.displayName }}</span>
            <v-chip-group
              v-model="tempRelation[rule.id]"
              active-class="primary--text"
              :mandatory="!rule.isOptional"
              :multiple="rule.isMultiple"
            >
              <v-chip
                v-for="(node, i) in selectedNodes
                  .filter(
                    (x) =>
                      rule.allowTagTypes.indexOf(x.getAttribute('type')) > -1
                  )
                  .map((x) => {
                    return {
                      text: x.innerText,
                      id: x.getAttribute('data-markus-markup-id'),
                    };
                  })"
                :key="`${node.text}_${i}`"
                :value="`${node.id}`"
              >
                {{ `${node.text}_${i}` }}
              </v-chip>
            </v-chip-group>
          </v-card-text>
        </template>
        <!-- <v-radio-group
          inline
          label="LOCATION - location of the main object"
          v-model="location"
        >
          <template
            v-if="selectedNodes"
            v-for="(node, i) in selectedNodes
              .filter((x) => x.getAttribute('type') == 'placeName')
              .map((x) => x.innerText)"
            :key="`${node}_${i}`"
          >
            <v-radio
              :label="`${node}_${i}`"
              :value="`${node}_${i}`"
              multiple
            ></v-radio>
          </template>
        </v-radio-group> -->
        <v-list
          lines="two"
          subheader
        >
          <v-list-subheader>Property</v-list-subheader>
          <v-list-item
            title="Sound"
            subtitle="Auto-update apps at any time. Data charges may apply"
          >
            <template #prepend>
              <v-checkbox v-model="sound" />
            </template>
          </v-list-item>
          <v-list-item
            title="Auto-add widgets"
            subtitle="Automatically add home screen widgets"
          >
            <template #prepend>
              <v-checkbox v-model="widgets" />
            </template>
          </v-list-item>
        </v-list>
      </v-card>
    </v-dialog>
  </span>
</template>
<style scope>
pre.markusDoc pre {
  padding: 1.5rem;
  white-space: pre-wrap; /* Since CSS 2.1 */
  white-space: -moz-pre-wrap; /* Mozilla, since 1999 */
  white-space: -pre-wrap; /* Opera 4-6 */
  white-space: -o-pre-wrap; /* Opera 7 */
  word-wrap: break-word; /* Internet Explorer 5.5+ */
}
pre.markusDoc span.passage {
}
.v-chip--selected {
  background-color: lightblue !important;
}
</style>
