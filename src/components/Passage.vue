<!-- eslint-disable vue/no-v-for-template-key-on-child -->
<script setup lang="ts">
// @ts-nocheck - DOM selection and Cheerio types are migrated incrementally.
// Passage.vue owns selection UI and maps Cheerio passage nodes to Vue Box components.
// import { useDrag } from "vue3-dnd";
// import { toRefs } from "@vueuse/core";
import { useTextSelection } from '@vueuse/core'
import Box from "../components/Box.vue";
import { isProxy, toRaw } from 'vue';
import {
  computed,
  ref,
  watch,
  onMounted,
//   mergeProps,
} from "vue";

const emit = defineEmits(['modified', 'setDict'])
const self = ref()
const props = defineProps(["passage", "showTags", "showId" ,"allowTagTypes"]);
const passage_local = ref(null)
const top = ref(0)
const left = ref(0)
const tagType = ref("")
const showMarkup = ref(false)
const markupBtn = ref()

const targetNode = ref(null)
const targetContent = ref(null)

// const parentEl = useParentElement(self.value)
// const extractor = (event) =>
//   event instanceof Touch ? null : [event.offsetX, event.offsetY]
// const { x, y, sourceType } = useMouse({ 
//   target: parentEl, type: extractor })

const computedStyle = computed(() => {
      if (self.value && selection.value.text.length > 0) {
        console.log('position: relative;top: ' + (parseFloat(top.value) )+"px; left: " + (parseFloat(left.value) )+"px;")
        return 'visibility:visible;position: relative;top: ' + (parseFloat(top.value) ) +"px; left: " + (parseFloat(left.value) )+"px;"
      } else {
        return 'position: relative;visibility:hidden'
      }
      
});
const selection = ref(useTextSelection())
const selected = ref()

onMounted(() => {
  console.log(props.passage)
  passage_local.value = props.passage;
  // document.addEventListener("selectionchange", sampleFn);
});
// import { ref, watch, onMounted, onUnmounted } from "vue";
// const passage = props.passage;

watch(
  () => props.passage,
  (newValue) => {
    // console.log("props.passage" + newValue);
    passage_local.value = newValue;
    // markusDoc.value = newValue;
  },{ deep: true, immediate: true }
);

watch(() =>selection,
(newValue) => {
  // console.log(newValue.value)
  if (self.value.contains(newValue.value.selection.anchorNode) && !markupBtn.value.contains(newValue.value.selection.anchorNode)) {
    selected.value = {...newValue.value}
    top.value = newValue.value.rects[0].top + 20 -  self.value.getBoundingClientRect().top
    left.value = newValue.value.rects[0].left + newValue.value.rects[0].width  - self.value.getBoundingClientRect().left
    console.log(newValue.value.rects[0], computedStyle.value)
    console.log(self.value,newValue.value.selection, self.value.contains(newValue.value.selection.anchorNode))
  } else if(!markupBtn.value.contains(newValue.value.selection.anchorNode)){
    selected.value = {...newValue.value}
  }
},{ deep: true})

watch(
  () => passage_local,
  (newValue) => {
    // console.log("passage_local" + passage_local);
    // passage_local.value = newValue;
    // markusDoc.value = newValue;
    console.log(newValue)
  },{ deep: true, immediate: true }
);

function comments() {
  const comment = `${JSON.stringify(
    props.passage.comments.map((x) =>
      props.passage.unicodeUtil.escapeUnicode(x)
    )
  ).replace(/"/gm, "&quot;")}`;
  //   console.log(comment);
  return comment;
}

/**
 * Resolve the entity ID across CBDB, camel-cased, lowercase, and time-period
 * markup attribute conventions used by existing MARKUS files.
 */
function getObjId(node) {
  const $node = props.passage.$(node)
  const type = ($node.attr('type') || '').toLowerCase()
  const cbdbId = $node.attr('cbdbid')
  if (cbdbId) return props.passage.unicodeUtil.toUnicode(cbdbId)

  const attributes = node.attribs || {}
  const typeIdName = `${type}_id`
  const matchingIdAttr = Object.keys(attributes).find((name) => {
    const normalized = name.toLowerCase()
    return normalized === typeIdName || normalized.endsWith('_id')
  })

  if (matchingIdAttr) {
    const id = $node.attr(matchingIdAttr) || ''
    if (id) return props.passage.unicodeUtil.toUnicode(id)
  }

  const timePeriodId = $node.attr('data-time-period')
  if (timePeriodId) return props.passage.unicodeUtil.toUnicode(timePeriodId)

  return ''
}

function markup(){
  // passage_local.contents
  // console.log(selected.value)
  // const range = selected.value.ranges[0]
  const index = targetNode.value
  let text = passage_local.value.contents[index].data
  const range = targetContent.value
  text = text.substring(0,range.endOffset) + "</span>" + text.substring(range.endOffset)
  text = text.substring(0,range.startOffset) + `<span class='markup manual unsolved ${tagType.value}' type='${tagType.value}' ${["fullName" , "partialName"].indexOf(tagType.value) > -1 ? "cbdbid" : `${tagType.value}_id`}=''>` + text.substring(range.startOffset)
  // console.log(text)
  // console.log(passage_local.value.contents[index], selection.value)

  props.passage.replaceNode(passage_local.value.contents[index],text)
  setTimeout(function () { emit('modified') }, 1000)
  // console.log(selection.value.selection.anchorNode)
  // console.log(selection.value.ranges[0].startContainer.parentElement.getAttribute('index'))
}

function print(a) {
  const $ = props.passage.$
  const clone = $(a).clone()
  clone.attr('obj-id', getObjId(a))
  return $.html(clone)
}

function removeTag(obj) {
  let _node = obj.node;


  if (isProxy(_node)) {
    _node = toRaw(_node)
  }

  props.passage.removeTag(_node)
  // console.log(props.passage.$(_node))
  setTimeout(function () { emit('modified') }, 1000)
}

function updateId(obj) {
  // props.passage.$(obj.value).attr('cbdbid')
  let _node = obj.node;


  if (isProxy(_node)) {
    _node = toRaw(_node)
  }

  
  // console.log(_node)
  // if ('cbdbid' in _node.attribs) {
  //   props.passage.$(_node).attr('cbdbid', obj.id)
  // } else {
  //   props.passage.$(_node).attr(`${props.passage.$(_node).attr('type')}-id`, obj.id)
  // }
  props.passage.updateNode(_node, obj.id)
  // console.log(props.passage.$(_node))
  setTimeout(function () { emit('modified') }, 1000)
  // passage_local.value = props.passage;
  // console.log(props.passage.$(_node).attr('cbdbid'), obj)
}
function doMarkup() {
  showMarkup.value = true

  console.log(selected.value)
  const range = selected.value.ranges[0]
  const index = range.startContainer.parentElement.getAttribute('index')
  // let text = passage_local.value.contents[index].data
  // text = text.substring(0,range.endOffset) + "</span>" + text.substring(range.endOffset)
  // text = text.substring(0,range.startOffset) + `<span class='markup' type='${tagType.value}' ${["fullName" , "partialName"].indexOf(tagType.value) > -1 ? "cbdbid" : `"${tagType.value}-id"`}=''>` + text.substring(range.startOffset)

  targetNode.value = index
  targetContent.value = {startOffset: range.startOffset, endOffset: range.endOffset}
}

function cancelMarkup() {
  showMarkup.value = false
  targetNode.value = null
  targetContent.value = null
}

</script>
<template>
  {{ tagType }}
  <v-dialog
    v-model="showMarkup"
    persistent
    width="auto"
  >
    <v-card>
      <v-card-title class="text-h5">
        Choose tag type
      </v-card-title>
      <v-card-text>
        <v-select
          v-model="tagType"
          clearable
          label="Tag type"
          density="comfortable"
          :items="props.allowTagTypes"
        />
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          color="green-darken-1"
          variant="text"
          @click="cancelMarkup()"
        >
          Cancel
        </v-btn>
        <v-btn
          color="green-darken-1"
          variant="text"
          @click="markup(); cancelMarkup()"
        >
          Markup
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
  <span
    v-if="passage_local"
    :id="`passage${passage_local.id}`"
    ref="self"
    type="passage"
  >    
    <div
      ref="markupBtn"
      :style="computedStyle"
    >
      <v-btn @click="doMarkup()"> Markup</v-btn>
    </div>
    <span
      class="commentContainer"
      :value="comments()"
    >
      <span
        class="glyphicon glyphicon-comment"
        type="commentIcon"
        style=""
        aria-hidden="true"
        :data-markus-passageid="`passage${passage_local.id}`"
      />
    </span>
    <template
      v-for="(node, index) in passage_local.contents"
      :key="index"
    >
      <template v-if="node.nodeType === 3 || passage_local.$(node).attr('type') == undefined"><span :index="index">{{ node.nodeValue }}</span></template>
      <Box
        v-else
        :class="`passage ${props.showTags ? 'showTags' : ''} ${props.showId ? 'showId' : ''}`"
        :node="node"
        :name="passage_local.$(node).prop('innerText')"
        :type="passage_local.$(node).attr('type')"
        :is-dropped="false"
        :content="print(node)"
        :markus-markup-id="passage_local.$(node).attr('data-markus-markup-id')"
        :obj-id="getObjId(node)"
        @set-dict="function(obj){emit('setDict', obj)}"
        @update-id="updateId"
        @remove-tag="removeTag"
      />
    </template>
  </span>
</template>
<style>

.showId.showTags .markup::after {
  content: "(" attr(obj-id) ")" "<" attr(type) ">";
  font-size: xx-small;
  /* position: absolute; */
}

.showTags .markup::after {
  content: "<" attr(type) ">";
  font-size: xx-small;
  /* position: absolute; */
}


.showId .markup::after {
  content: "(" attr(obj-id) ")";
  font-size: xx-small;
  /* position: absolute; */
}

.showTags .markup::after {
  content: "<" attr(type) ">";
  font-size: xx-small;
  /* position: absolute; */
}
.showTags .markup:hover {
  text-decoration: underline;
  /* transform-origin: left;
  transform: scaleX(1); */
}
.showId .markup:hover {
  text-decoration: underline;
  /* transform-origin: left;
  transform: scaleX(1); */
}
</style>
