<script setup lang="ts">
// @ts-nocheck - DnD, Vuetify, and store types are migrated incrementally.
// HomeView.vue is the workspace coordinator: file I/O, document state, events, and dialogs.
import MarkusDoc from "@/components/MarkusDoc.vue"
import Container from "@/components/ElementContainer.vue"
import DnDEditor from "@/components/DnDEditor.vue"
import Dictionary from '@/components/DictionaryBlock.vue'
import InfoAndLink from '@/components/InfoAndLink.vue'
import Footer from '@/components/Footer.vue'
import TagTypeManager from '@/components/TagTypeManager.vue'

import { storeToRefs } from "pinia";
import { useFileStore } from "@/store/app.js";
import EventRule from "@/markus/eventRule";
import JsonEditorVue from "json-editor-vue";
import { DndProvider } from "vue3-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
// import { 
//   // directoryOpen, 
//   fileSave, supported } from "browser-fs-access";
import schema from "@/assets/defaultSchema.json";
import defaultMetaSchema from "@/assets/defaultMetadataSchema.json";

import { useFileIO } from '@/composables/useFileIO';
import { mergeTagsOnLoad } from '@/markus/tagSync';
import sysVersion from '@/assets/version.json'
import type { TagConfig } from '@/types'

// import { deepUnref } from 'vue-deepunref'

// To Do :

// add dictionary ./f
// add id sorting. obj_name|placename_id|seq|verion

import {
  // computed,
  ref,
  computed,
  toRaw,
  watch,
  watchEffect,
  onMounted,
  mergeProps,
} from "vue";
import {parse, getTagsById} from "@/markus/markusParser";
// import { objectOmit } from "@vueuse/core"
// import { xml } from "cheerio"

const markusDoc = ref(null);
const version = ref(sysVersion.web)

const store = useFileStore();
const {
  // isDragging,
  // eventSchema,
  showTagNameInText,
  showTagIdInText,
  eventRules,
  relations,
  events,
} = storeToRefs(store);

// File I/O is owned by the composable; `homeHandle` and `allFiles` come from it.
const {
  allFiles,
  openWorkspace,
  refreshWorkspace,
  getFileByName,
  readFileAsText,
  saveTextToFile,
  saveJSONToFile,
  ensureJSONFile,
  readJSONFile,
} = useFileIO();

const file = ref(null);
const markusFiles = ref([])
// const eventFile = ref(null);
const showVersion = ref(false)
// const text = ref(null);
// const metadata = ref({});
// const event = ref({});
// const metaDataDialog = ref(false);
const eventSchemaDialog = ref(false);
const eventsDialog = ref(false);

const listEventDialog = ref(false);
const tagManagerDialog = ref(false);
const editEventIndex = ref(-1)
const tab = ref("two")
const eventRulesSetting = ref([...schema]);
const eventsEditorModel = computed({
  get: () => events.value.value,
  set: (value) => {
    if (!Array.isArray(value)) return
    events.value = {
      ...events.value,
      value,
    }
  },
})

const searchTerm = ref("")
const dictionary = ref("")
// `tagTypes` is derived from `eventRulesSetting` — distinct allowTagTypes
// across all rules. Computed so it stays in sync without an explicit watcher.
const tagTypes = computed(() => {
  const seen = new Set<string>()
  for (const rule of eventRulesSetting.value) {
    for (const t of (rule.allowTagTypes ?? [])) seen.add(t)
  }
  return Array.from(seen)
})

const defaultMetaData = ref({})
const systemTags = ref<TagConfig>({})
const notUpdate = ref(true);
const drawer1 = ref(false);
const drawer2 = ref(false);

const eventsContent = ref(null)

const defaultMarkusJSON = {
  "version": sysVersion.schema,
  value:[]
}
// const defaultMetaDataSchemaFile =ref(null)

onMounted(() => {
  eventRules.value = eventRulesSetting.value.map((x) => new EventRule(x));
});

// Rebuild EventRule instances whenever the raw schema changes. `watchEffect`
// auto-tracks `eventRulesSetting.value` and avoids the previous deep watcher
// (which incorrectly received the ref itself as `newValue`).
watchEffect(() => {
  eventRules.value = eventRulesSetting.value.map((x) => new EventRule(x))
});

watch(() => markusDoc, 
(newValue) =>{
  console.log("markusFiles loaded", newValue)

},{ deep: true, immediate: true  });

watch(()=> editEventIndex,
  (newValue) => {
    if (newValue.value != -1) {
      relations.value = events.value.value[newValue.value]
    } else {
      relations.value = {}
    }

    // console.log(newValue.value, relations.value);
    // eventRules.value = eventRulesSetting.value.map((x) => new EventRule(x));
  },
  { deep: true }
);

watch(
  () => relations,
  (newValue) => {
    console.log(newValue);
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
  { deep: true }
);

async function modified(){
  console.log('modified')
  // const rawContent = markusDoc.value.toExport()
  const fileName = markusDoc.value.rawfileName
  // const fileHandle = await homeHandle.value.getFileHandle(fileName, { create: true })
  // await fileSave(
  //   new Blob([rawContent]),
  //   { fileName: file.value.name },
  //   fileHandle
  // );

  await saveTextToFile(markusDoc.value.rawfileName, markusDoc.value.toExport())
  // await saveAllMetadata();
  // allFiles.value = await updateWorkingSpace(homeHandle.value)
  // await updateWorkingSpace()
  updateMarkusFilesHandles()
  // markusDoc.value = null
  selectFile(markusFiles.value.filter(x => x.name == fileName)[0])
}

function setDict(query) {
  tab.value = 'dict'
  console.log(query)
  const _searchTerm = query.searchTerm
  const _dictionary = query.dictionary
  setTimeout(function(){
    if (typeof _searchTerm === 'object') {
      searchTerm.value = _searchTerm
    }
    if (_dictionary && _dictionary.length > 0) {
      dictionary.value = _dictionary
    }
    console.log(searchTerm, dictionary)
  } ,500)
}

async function updateVariableJSONContent(variableName, fileName){
  variableName.value = await readJSONFile(fileName)
}

async function updateDefaultMetadata(){
  await ensureJSONFile("defaultMetadataSchema.json", defaultMetaSchema)
  await updateVariableJSONContent(defaultMetaData, "defaultMetadataSchema.json")
}

async function updateEventRulesSetting(){
  await ensureJSONFile("rules.json", eventRulesSetting.value)
  await updateVariableJSONContent(eventRulesSetting, "rules.json")
}

async function updateSystemTagConfig(){
  // Load tag-config.json if it already exists; otherwise systemTags stays {}
  // and will be written on the first document load (mergeTagsOnLoad).
  // Do NOT pre-create an empty file — that triggers a write error in synced
  // folders (Dropbox/iCloud) where the file doesn't exist yet.
  if (getFileByName("tag-config.json")) {
    systemTags.value = await readJSONFile<TagConfig>("tag-config.json")
  }
}

async function saveSystemTags(tags?: TagConfig) {
  if (tags) systemTags.value = tags
  try {
    await saveJSONToFile("tag-config.json", systemTags.value, false)
  } catch (e) {
    console.warn('[tag-sync] Could not persist tag-config.json:', e)
  }
}

async function initialEventsJSONFiles(){
  await Promise.all(markusFiles.value.map(async (markusFile) => {
    await ensureJSONFile(markusFile.name.replace(/html$/, 'json'), defaultMarkusJSON, false)
  }));

  await ensureJSONFile('xmarkus-metadata.json', [], false)
  await refreshWorkspace()
}

function updateMarkusFilesHandles () {
  markusFiles.value = allFiles.value.filter(
    (x) => x.name.endsWith(".html")
  );
}

async function trigger() {
  await openWorkspace()
  await updateDefaultMetadata()
  await updateEventRulesSetting()
  await updateSystemTagConfig()

  updateMarkusFilesHandles()
  await initialEventsJSONFiles()
  drawer1.value = true;
  drawer2.value = true;
}

async function readAllFiles(files) {
    const promises = files.map(file => readFileAsText(file));
    return await Promise.all(promises);
}

async function saveAllMetadata() {
  const restOfMarkusFiles = markusFiles.value.filter(x => x.name != file.value.name)


  const contents = await readAllFiles(restOfMarkusFiles)
  const metadata = contents.reduce((acc,x, i)=> {
    const fileName = restOfMarkusFiles[i].name
    acc[fileName] = parse(x, fileName)._metadata.metadata
    return acc
  },{})
  metadata[file.value.name] = JSON.parse(JSON.stringify(markusDoc.value._metadata.metadata))

  await saveJSONToFile('xmarkus-metadata.json', metadata, true)

}

async function saveMetadata() {
  const fileName = markusDoc.value.rawfileName
    await saveTextToFile(fileName, markusDoc.value.toExport(), false)
    await saveAllMetadata();
    await refreshWorkspace()
    updateMarkusFilesHandles()
    selectFile(markusFiles.value.filter(x => x.name == fileName)[0])
}

async function saveEvents() {
  console.log(events.value)
  await saveJSONToFile(file.value.name.replace(/html$/, 'json'), events.value)

}

async function saveEventRulesSetting() {
  notUpdate.value = false;
  await saveJSONToFile("rules.json", eventRulesSetting.value)
  setTimeout(() => {
    notUpdate.value = true;
  }, 1000);

}

async function addEventImpt() {
  // console.log(relations.value)
  store.addEvent();
  await saveEvents()
}

async function delEventImpt(){
  store.delEvent(editEventIndex.value);
  await saveEvents()
  editEventIndex.value = -1;
}


async function updateEventImpt() {
  // console.log(relations.value)
  store.updateEvent(editEventIndex.value);
  await saveEvents()
  editEventIndex.value = -1;
}

function variablesReset() {
  editEventIndex.value = -1;
}

// `getFileByName` is provided by useFileIO

function collectionObjectsBy(jsonObj, fieldNames, pick) {
  fieldNames = [fieldNames].flat()
  // schema.value
    let result = [];

    function scan(obj) {
        if (typeof obj === 'object' && obj !== null) {
            const keys = Object.keys(obj)
            if (fieldNames.reduce((acc,x) => acc || keys.includes(x) ,false)) {
                result.push(pick(fieldNames,obj));
            }
            for (let key in obj) {
                
              if (Array.isArray(obj[key])) {
                  obj[key].forEach(item => scan(item));
              } else if (typeof obj[key] === 'object' && obj[key] !== null) {
                  scan(obj[key]);
              }
                
            }
        }
    }
    if (Array.isArray(jsonObj)) {
      jsonObj.forEach(item => scan(item));
    }
    
    return result.flat();
}

function collectObjectsByFields(jsonObj, fieldNames) {
  return collectionObjectsBy(jsonObj, fieldNames, function(_fieldNames, obj){
    return _fieldNames.map(x => obj[x])
  }).flat()
}


function collectObjectsHasFields(jsonObj, fieldNames) {
  return collectionObjectsBy(jsonObj, fieldNames, function(_fieldNames, obj){
    return obj
  })
}

function updateEventIdsWithRules(eventsRaw, markusTemp) {
  // console.log(eventRulesSetting.value)
  // const timePeriodObjsForPatch = collectObjectsWithMarkusId(eventsRaw).filter(x => x.type == 'timePeriod')
  const rules = collectObjectsHasFields(eventRulesSetting.value,'xmarkusIdRewrite')

  let ObjsForPatch = collectObjectsByFields(eventsRaw,rules.map(x => x.id))
  const tags = getTagsById(
    markusTemp,
    ObjsForPatch.map(x => x.markus_id),
    [
      'cbdbid',
      'data-time-period',
      ...ObjsForPatch.map(x => `${String(x.type || '').toLowerCase()}_id`),
    ]
  )
  // console.log(tags)
  rules.forEach(x => {
    ObjsForPatch = collectObjectsByFields(eventsRaw,x.id)
    ObjsForPatch.forEach(obj => {
      const tag = tags.find(tag => tag.attribs["data-markus-markup-id"] == obj.markus_id)
      if (!tag) return
      const tagAttrib = tag.attribs
      const type = (tagAttrib.type || '').toLowerCase()
      const idAttrName = Object.keys(tagAttrib).find(name =>
        name.toLowerCase() === 'cbdbid' ||
        name.toLowerCase() === `${type}_id` ||
        name.toLowerCase() === 'data-time-period'
      )
      if (!idAttrName) return
      const sourceId = tagAttrib[idAttrName]
      if (!sourceId) return
      obj.id = x.xmarkusIdRewrite.reduce((acc, rewrite) => {
      return acc.replace(new RegExp(rewrite.pattern || '', rewrite.flags|| ''),rewrite.replacement || '')
    }, sourceId)
    })
  })
  
  // const tags = getTagsById(markusTemp, timePeriodObjsForPatch.map(x => x.markus_id), ['timeperiod_id'])
  // 
  // console.log(tags, eventsRaw)
  // console.log(collectObjectsWithMarkusId(eventsRaw))
  // console.log()
  return eventsRaw
}

async function selectFile(_file) {
  if (file.value != null) {
    await saveEvents()
  }  
  variablesReset()
  file.value = _file;
  
  // console.log(file.value)
  const JSONFileName = file.value.name.replace(/html$/, "json")
  
  const eventsSave = getFileByName(JSONFileName)
  // console.log(eventsSave)
  // if ()
  if (eventsSave !== null) {    
    await updateVariableJSONContent(eventsContent,JSONFileName)
  }
  let eventsRaw = toRaw(eventsContent.value)

  const markusFileContent = await readFileAsText(getFileByName(file.value.name))

  if (Array.isArray(eventsRaw)){    
    eventsRaw = {...defaultMarkusJSON, value:eventsRaw}
  }
  // } else {
  //   events.value = toRaw(eventsContent.value)
  // }
  events.value = updateEventIdsWithRules(eventsRaw, markusFileContent)
  // events.value = eventsRaw
  saveJSONToFile(JSONFileName, events.value)
  // console.log(events.value)

  markusDoc.value = parse(markusFileContent,file.value.name) 
  markusDoc.value._metadata.metadata = {...defaultMetaData.value ,...markusDoc.value._metadata.metadata}

  // Sync tag configs between this document and the workspace system tags.
  // Work on a shallow copy so mergeTagsOnLoad can mutate it freely; then
  // push the result back through applyTagConfig which calls _syncTagsToMetadata.
  const docTagsCopy = { ...markusDoc.value._tags }
  const { docChanged, systemChanged } = mergeTagsOnLoad(docTagsCopy, systemTags.value)
  if (docChanged) {
    markusDoc.value.applyTagConfig(docTagsCopy)
  }
  if (systemChanged) {
    try {
      await saveJSONToFile("tag-config.json", systemTags.value, false)
    } catch (e) {
      console.warn('[tag-sync] Could not persist tag-config.json:', e)
    }
  }
  if (markusDoc.value.isChanged) {
    await saveTextToFile(file.value.name, markusDoc.value.toExport())
  }  

}
function showEvents() {
  
}
</script>
<template>
  <v-app id="inspire">
    <DndProvider :backend="HTML5Backend">
      <v-system-bar>
        <!-- {{ version }} -->
        <!-- <router-link to="/two">Two</router-link> -->
        <v-spacer />
        <span
          style="font-weight: bold; width:100%; text-align:start;"
          @mouseover="showVersion = true"
          @mouseleave="showVersion = false"
        > {{ `${!showVersion ? 'X-MARKUS' : version}` }}</span>
        <!-- <v-icon @click="toggle">mdi-square</v-icon>

        <v-icon>mdi-circle</v-icon>

        <v-icon>mdi-triangle</v-icon> -->
      </v-system-bar>

      <v-navigation-drawer
        permanent
        color="grey-lighten-3"
        rail
      >
        <v-btn
          class="d-block text-center mx-auto mt-4"
          color="grey-darken-1"
          size="36"
          icon="mdi-folder-open"
          @click="trigger"
        />
        <v-btn
          class="d-block text-center mx-auto mt-4"
          color="grey-darken-1"
          size="36"
          icon="mdi-book-open  mdi-flip-h"
          @click="drawer1 = !drawer1"
        />
        <v-btn
          class="d-block text-center mx-auto mt-4"
          color="grey-darken-1"
          size="36"
          icon="mdi-book-open"
          @click="drawer2 = !drawer2"
        />

        <!-- <v-avatar
        class="d-block text-center mx-auto mt-4"
        color="grey-darken-1"
        size="36"
        ><v-icon icon="mdi-home" />
      </v-avatar> -->

        <v-divider class="mx-3 my-5" />
        <v-tooltip text="Show tag">
          <template #activator="{ props: tooltip }">
            <v-btn
              class="d-block text-center mx-auto mt-4"
              color="grey-darken-1"
              size="36"
              icon="mdi-xml"
              v-bind="tooltip"
              @click="showTagNameInText = !showTagNameInText"
            />
          </template>
        </v-tooltip>
        <v-tooltip text="Show Id">
          <template #activator="{ props: tooltip }">
            <v-btn
              class="d-block text-center mx-auto mt-4"
              color="grey-darken-1"
              size="36"
              icon="mdi-identifier"
              v-bind="tooltip"
              @click="showTagIdInText = !showTagIdInText"
            />
          </template>
        </v-tooltip>
        <v-tooltip text="Manage tag types">
          <template #activator="{ props: tooltip }">
            <v-btn
              class="d-block text-center mx-auto mt-4"
              color="grey-darken-1"
              size="36"
              icon="mdi-tag-multiple"
              v-bind="tooltip"
              :disabled="!markusDoc"
              @click="tagManagerDialog = true"
            />
          </template>
        </v-tooltip>
        <v-divider class="mx-3 my-5" />
        <v-dialog
          v-model="eventSchemaDialog"
          fullscreen
          :scrim="false"
          transition="dialog-bottom-transition"
        >
          <template #activator="{ props: dialog }">
            <v-tooltip text="Schema">
              <template #activator="{ props: tooltip }">
                <v-btn
                  class="d-block text-center mx-auto mt-4"
                  color="grey-darken-1"
                  size="36"
                  icon="mdi-code-json"
                  v-bind="mergeProps(dialog, tooltip)"
                />
              </template>
            </v-tooltip>
          </template>
          <v-card>
            <v-toolbar
              dark
              color=""
            >
              <v-btn
                icon
                dark
                @click="eventSchemaDialog = false; saveEventRulesSetting()"
              >
                <v-icon>mdi-close</v-icon>
              </v-btn>
              <v-toolbar-title>Settings</v-toolbar-title>
              <!-- <v-spacer></v-spacer>
              <v-toolbar-items>
                <v-btn variant="text" @click="saveEventRulesSetting">
                  Save
                </v-btn>
              </v-toolbar-items> -->
            </v-toolbar>
            <v-list
              lines="two"
              subheader
            >
              <v-list-subheader> Schema editor</v-list-subheader>
              <JsonEditorVue
                v-model="eventRulesSetting"
                v-bind="{
                  mainMenuBar: false,
                  navigationBar: false,
                  statusBar: false,
                }"
              />
            </v-list>
          </v-card>
        </v-dialog>
        <v-dialog
          v-model="eventsDialog"
          fullscreen
          :scrim="false"
          transition="dialog-bottom-transition"
        >
          <template #activator="{ props: dialog }">
            <v-tooltip text="Events">
              <template #activator="{ props: tooltip }">
                <v-btn
                  class="d-block text-center mx-auto mt-4"
                  color="grey-darken-1"
                  size="36"
                  icon="mdi-application-parentheses"
                  v-bind="mergeProps(dialog, tooltip)"
                />
              </template>
            </v-tooltip>
          </template>
          <v-card>
            <v-toolbar
              dark
              color=""
            >
              <v-btn
                icon
                dark
                @click="eventsDialog = false; saveEvents()"
              >
                <v-icon>mdi-close</v-icon>
              </v-btn>
              <v-toolbar-title>Settings</v-toolbar-title>
              <!-- <v-spacer></v-spacer>
              <v-toolbar-items>
                <v-btn variant="text" @click="saveEvents"> Save </v-btn>
              </v-toolbar-items> -->
            </v-toolbar>
            <v-list
              lines="two"
              subheader
            >
              <v-list-subheader>Events viewer</v-list-subheader>
              <JsonEditorVue
                v-model="eventsEditorModel"
                v-bind="{
                  mainMenuBar: false,
                  navigationBar: false,
                  statusBar: false,
                }"
              />
            </v-list>
          </v-card>
        </v-dialog>
        <v-divider class="mx-3 my-5" />
        <InfoAndLink />
      </v-navigation-drawer>

      <v-navigation-drawer
        v-model="drawer1"
        width="200"
        :scrim="true"
        temporary
      >
        <v-sheet
          color="grey-lighten-5"
          height="128"
          width="100%"
        />
        <v-list lines="one">
          <v-list-item
            v-for="(file, i) in markusFiles.sort(function (a, b) {
              return a.name.localeCompare(b.name)
            })"
            :key="i"
            link
          >
            <v-tooltip
              :text="file.name"
              width="20rem"
              style=" overflow-wrap: break-word;"
            >
              <template #activator="{ props }">
                <v-list-item-title
                  v-bind="props"
                  :class="markusDoc && markusDoc.rawfileName == file.name ? 'text-subtitle-2 fileSelected' : 'text-subtitle-2'"
                  @click="selectFile(file); drawer1 = false"
                >
                  {{ i }} - {{ file.name }}
                </v-list-item-title>
              </template>
            </v-tooltip>
          </v-list-item>
        </v-list>
      </v-navigation-drawer>

      <!-- <v-app-bar flat height="72" class="px-3" color="grey-lighten-4">
        <v-spacer></v-spacer>

        <v-responsive max-width="156">
          <v-text-field density="compact" hide-details rounded></v-text-field>
        </v-responsive>
      </v-app-bar> -->

      <v-main>
        <!-- <div @contextmenu="onContextMenu($event)"> -->
        <!-- {{ files }} -->
        <!-- {{ file ? file.name : "" }} -->
        <!-- <ContextMenu /> -->
        <!-- {{ markusDoc?.rawfileName }} -->
        <!-- {{ tagTypes }} -->
        <MarkusDoc
          v-if="markusDoc != null && markusDoc.rawfileName"
          :key="`${markusDoc.rawfileName}-${Date.now()}`"
          :markus-file="markusDoc"
          :schema-tags-types="tagTypes"
          @open-metadata-edit="tab = 'one'"
          @set-dict="setDict"
          @modified="modified"
        />
        <TagTypeManager
          v-model="tagManagerDialog"
          :markus-doc="markusDoc"
          :system-tags="systemTags"
          @modified="modified"
          @system-tags-changed="saveSystemTags"
        />
        <!-- </div> -->
        <!-- {{ text }} -->
        <!--  -->
        <Footer />
        <!-- <v-bottom-navigation>
          <div class="pl-lg-16 pr-lg-16 text-center" style="font-size: small">
            “COMARKUS: Contextual Annotation in X-MARKUS is part of <a href="https://www.infrastructurelives.eu/"
              target="_blank">The Lives and Afterlives of Material Infrastructures</a> and has received sponsorship from
            the European Research Council (ERC) under the European Union’s Horizon 2020 research and innovation
            programme (Grant agreement No. 101019509) and from the NWO (Dutch Research Council) (Grant agreement No.
            406.20.HW.006). <a href="https://www.gnu.org/licenses/agpl-3.0.en.html" target="_blank">AGPL-3.0
              license</a>.
          </div>
        </v-bottom-navigation> -->
        <!-- </v-footer> -->
      </v-main>

      <v-navigation-drawer
        v-model="drawer2"
        location="right"
        :scrim="false"
        permanent
        :width="500"
      >
        <v-card>
          <v-tabs
            v-model="tab"
            _bg-color="primary"
            comfortable
            grow
          >
            <v-tab value="two">
              Event
            </v-tab>
            <v-tab value="one">
              <v-icon icon="mdi-table" />
              <!-- <v-tooltip text="Metadata"> -->
              <!-- <template v-slot:activator="{ props: tooltip }">
                <v-btn
                  class="d-block text-center mx-auto mt-4"
                  color="grey-darken-1"
                  size="36"
                  icon="mdi-table"
                  v-bind="mergeProps(dialog, tooltip)"
                ></v-btn>
              </template>
            </v-tooltip> -->
            </v-tab>
            <v-tab value="dict">
              <v-icon icon="mdi-book-open-variant" />
            </v-tab>

            <!-- <v-tab value="three"><v-icon icon="mdi-code-json"></v-icon></v-tab> -->
          </v-tabs>

          <v-card-text>
            <v-window v-model="tab">
              <v-window-item value="one">
                <v-list
                  lines="two"
                  subheader
                >
                  <!-- <v-btn variant="outlined" block density="compact" @click="saveMetadata"> Save </v-btn> -->
                  <!-- <hr class="mt-4 mb-4"/> -->
                  <DnDEditor
                    v-if="markusDoc"
                    :key="markusDoc.filename"
                    v-model="markusDoc._metadata.metadata"
                    :allow-tag-types="tagTypes"
                    @save-metadata="saveMetadata"
                  />
                  <!-- <JsonEditorVue v-if="markusDoc"
                v-model="markusDoc._metadata.metadata"
                v-bind="{
                  mainMenuBar: true,
                  navigationBar: true,
                  statusBar: true,
                }"
              /> -->
                </v-list>
              </v-window-item>

              <v-window-item value="two">
                <Container
                  v-if="notUpdate"
                  v-model="relations"
                  :rule="eventRules"
                  :edit-event-index="editEventIndex"
                  @add-event="addEventImpt"
                  @update-event="updateEventImpt"
                  @cancel-event="editEventIndex = -1"
                  @del-event="delEventImpt"
                />
                <v-dialog
                  v-model="listEventDialog"
                  scrollable
                  width="auto"
                >
                  <template #activator="{ props }">
                    <v-btn
                      :disabled="events.value.length < 1"
                      v-bind="props"
                      density="compact"
                      @click="showEvents"
                    >
                      Show
                      Event{{ events.value.length > 1 ? 's' : '' }} ({{ events.value.length }})
                    </v-btn>
                  </template>
                  <v-card>
                    <v-card-title>Select Event</v-card-title>
                    <v-divider />
                    <v-card-text style="height: 300px;">
                      <!-- {{editEventIndex}} -->
                      <v-radio-group
                        v-model="editEventIndex"
                        column
                      >
                        <template
                          v-for="(event, index) in events.value"
                          :key="JSON.stringify(event)"
                        >
                          <v-radio
                            :label="Object.entries(event).map(x => `${x[0]}:[${JSON.stringify([x[1]].flat().map(y => y.text || y).join(','))}]`).sort().join(',')"
                            :value="index"
                          />
                        </template>
                        <!-- <v-radio 
              label="None"
              value="-1"
            ></v-radio> -->
                      </v-radio-group>
                    </v-card-text>
                    <v-divider />
                    <v-card-actions>
                      <!-- <v-btn
            color="blue-darken-1"
            variant="text"
            @click="listEventDialog = false"
          >
            Close
          </v-btn> -->
                    </v-card-actions>
                  </v-card>
                </v-dialog>
              </v-window-item>

              <v-window-item value="three">
                <JsonEditorVue
                  v-model="eventRulesSetting"
                  v-bind="{
                    mainMenuBar: false,
                    navigationBar: false,
                    statusBar: false,
                  }"
                />
                <!-- <v-dialog
          v-model="eventSchemaDialog"
          fullscreen
          :scrim="false"
          transition="dialog-bottom-transition"
        >
          <template v-slot:activator="{ props: dialog }">
            <v-tooltip text="Schema">
              <template v-slot:activator="{ props: tooltip }">
                <v-btn
                  class="d-block text-center mx-auto mt-4"
                  color="grey-darken-1"
                  size="36"
                  icon="mdi-code-json"
                  v-bind="mergeProps(dialog, tooltip)"
                ></v-btn>
              </template>
            </v-tooltip>
          </template>
          <v-card>
            <v-toolbar dark color="primary">
              <v-btn icon dark @click="eventSchemaDialog = false">
                <v-icon>mdi-close</v-icon>
              </v-btn>
              <v-toolbar-title>Settings</v-toolbar-title>
              <v-spacer></v-spacer>
              <v-toolbar-items>
                <v-btn variant="text" @click="saveEventRulesSetting">
                  Save
                </v-btn>
              </v-toolbar-items>
            </v-toolbar>
            <v-list lines="two" subheader>
              <v-list-subheader> Schema editor</v-list-subheader>
              <JsonEditorVue
                v-model="eventRulesSetting"
                v-bind="{
                  mainMenuBar: false,
                  navigationBar: false,
                  statusBar: false,
                }"
              />
            </v-list>
          </v-card>
        </v-dialog> -->
              </v-window-item>
              <v-window-item value="dict">
                <Dictionary
                  :search-term="searchTerm"
                  :dictionary="dictionary"
                />
              </v-window-item>
            </v-window>
          </v-card-text>
        </v-card>
        <!-- <v-dialog
          v-model="metaDataDialog"
          fullscreen
          :scrim="false"
          transition="dialog-bottom-transition"
        >
          <template v-slot:activator="{ props: dialog }">
            <v-tooltip text="Metadata">
              <template v-slot:activator="{ props: tooltip }">
                <v-btn
                  class="d-block text-center mx-auto mt-4"
                  color="grey-darken-1"
                  size="36"
                  icon="mdi-table"
                  v-bind="mergeProps(dialog, tooltip)"
                ></v-btn>
              </template>
            </v-tooltip>
          </template>
          <v-card>
            <v-toolbar dark color="primary">
              <v-btn icon dark @click="metaDataDialog = false; saveMetadata()">
                <v-icon>mdi-close</v-icon>
              </v-btn>
              <v-toolbar-title>Settings</v-toolbar-title>
              <v-spacer></v-spacer>
              <v-toolbar-items>
                <v-btn variant="text" @click="saveMetadata"> Save </v-btn>
              </v-toolbar-items>
            </v-toolbar>
            <v-list lines="two" subheader>
              <v-list-subheader>Metadata editor</v-list-subheader>
              <JsonEditorVue
                v-model="markusDoc._metadata.metadata"
                v-bind="{
                  mainMenuBar: true,
                  navigationBar: true,
                  statusBar: true,
                }"
              />
            </v-list>
          </v-card>
        </v-dialog> -->


        <!-- <v-list>
        <v-list-item v-for="n in 5" :key="n" link>
          <v-list-item-title>Item {{ n }}</v-list-item-title>
        </v-list-item>
      </v-list> -->
        <v-list>
          <!-- <v-list-item v-for="(n, i) in selectedNodes" :key="i" link>
          <v-list-item-title
            >{{ n.getAttribute("type") }} - {{ n.innerText }}</v-list-item-title
          >
        </v-list-item> -->
        </v-list>
      </v-navigation-drawer>
    </DndProvider>
  </v-app>
</template>
<style>
.mx-menu-ghost-host {
  position: fixed;
}
</style>
<style scoped>
.fileSelected {
  color:#1774a3;
}
</style>
