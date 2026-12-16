<script setup lang="ts">
// @ts-nocheck - Vue event and dictionary types are migrated incrementally.
import { watchDebounced } from '@vueuse/core'
// import { deepUnref } from 'vue-deepunref'
import {
  // computed,
  ref,
  watch,
  // onMounted,
//   mergeProps,
} from "vue";

const _props = defineProps([
  "searchTerm",
  "dictionary",
]);


watch(
  () => _props.dictionary,
  (newValue) => {
    if (Object.keys(dictionaries).indexOf(newValue) >  -1) {
        setDataSource(newValue)
    }
    // if (temp.searchTerm && temp.searchTerm.length > 0) {
    //     dictSearchTerm.value = temp.searchTerm
    // }
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
//   { deep: true}
);

watch(
  () => _props.searchTerm,
  (newValue) => {
    if (typeof newValue === 'object' && "getDictSearchTerm" in dict.value) {
        dictSearchTerm.value = dict.value.getDictSearchTerm(newValue)        
    }
    Object.values(newValue).map(x => x).forEach(x => {
      if (!history.value.includes(x)) {
        history.value.push(x)
      }}
    )
    history.value = history.value.slice(-5, history.value.length)
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
//   { deep: true}
);

/**
 * 
 * Fix the search id and term. found a way to switch by pick a default by dictionay
 * 
 */


const dictSearchTerm = ref("")
const dataSourceLabel = ref("")
const dict = ref({})
const history = ref([])

watchDebounced(dictSearchTerm,
 () => {
  // console.log("update"+ dictSearchTerm.value, dictSearchTerm.value.trim().length > 0, !history.value.includes(dictSearchTerm.value))
    if (dictSearchTerm.value.length > 0 && !history.value.includes(dictSearchTerm.value)) {
        history.value.push(dictSearchTerm.value)
        history.value = history.value.slice(-5, history.value.length)
    }
  },
  { debounce: 1000, maxWait: 2000 },
)


function setDataSource(source) {
    dataSourceLabel.value = source
    dict.value = dictionaries[source]
    dictSearchTerm.value = dict.value.getDictSearchTerm(_props.searchTerm)   
}

const dictionaries = {
    "CBDB" : {
        dictLabel: "Search name or ID",
        url: function(searchTerm = '') {
            return searchTerm === '' ? "" : `https://cbdb.fas.harvard.edu/cbdbapi/person.php?${searchTerm.match(/^[0-9]{1,}$/) !==  null ? 'id' : 'name'}=${searchTerm}`
        },
        getDictSearchTerm: function(searchTerm = '') {
          if (typeof searchTerm === 'object' && searchTerm.id.length > 0 && searchTerm.id.match(/^[0-9]{1,}$/)) {
            return searchTerm.id
          } else if (typeof searchTerm === 'object') {
            return searchTerm.term
          } else {
            return searchTerm
          }
        }
        // "`https://cbdb.fas.harvard.edu/cbdbapi/person.php?id=${dictSearchTerm}`"
    },
    "TGAZ" : {
        dictLabel: "Search place name",
        url: function(searchTerm) {
            return `https://dhumanities.github.io/markus/gis/index.html?n=${searchTerm}`
        },
        getDictSearchTerm: function(searchTerm = '') {
          // console.log(searchTerm.id)
          if (typeof searchTerm === 'object' && searchTerm.id.length > 0 && (searchTerm.id.startsWith("hvd_") || searchTerm.id.startsWith("twcada_"))) {
            return searchTerm.id
          } else if (typeof searchTerm === 'object') {
            return searchTerm.term
          } else {
            return searchTerm
          }
        }
    },
    "DILA Glossary": {
        dictLabel: "Search term",
        url: function(searchTerm) {
            return `https://glossaries.dila.edu.tw/search?utf8=%E2%9C%93&locale=en&term=${searchTerm}&commit=Search&search_outside=on`
        },
        getDictSearchTerm: function(searchTerm = '') {
          if (typeof searchTerm === 'object') {
            return searchTerm.term || ''
          } else {
            return searchTerm
          }
        }
    }
    
}

// const dictionaries = _dictionaries.reduce(())

</script>
<template>
  <v-card
    height="100%"
    class="pa-0 pm-0"
  >
    <v-card-text class="pa-0 pm-0">
      <v-list
        lines="two"
        subheader
      >
        <v-container class="pa-1 pm-0">
          <v-row>
            <v-col
              cols="12"
              class="pb-0"
            >
              <!-- {{ dictionaries[dataSourceLabel]?.dictLabel }} -->
              <v-text-field
                v-model="dictSearchTerm"
                clearable
                :label="dictionaries[dataSourceLabel]?.dictLabel || '' "
                type="text"
                variant="outlined"
                density="compact"
              >
                <!-- <template v-slot:prepend>
                  <v-tooltip location="bottom">
                    <template v-slot:activator="{ props }">
                      <v-icon
                        v-bind="props"
                        icon="mdi-help-circle-outline"
                      ></v-icon>
                    </template>

                    I'm a tooltip
                  </v-tooltip>
                </template> -->
                <template #append>
                  <v-menu>
                    <template #activator="{ props }">
                      <v-btn
                        slim
                        v-bind="props"
                        class="mt-n2"
                      >
                        <v-icon
                          icon="mdi-menu"
                          start
                        />
                        {{ dataSourceLabel }}
                      </v-btn>
                    </template>
                    <v-card>
                      <v-card-text class="pa-0">
                        <v-btn
                          v-for="(entries, i) in Object.entries(dictionaries)"
                          :key="i"
                          density="compact"
                          block
                          variant="text"
                          @click="setDataSource(entries[0])"
                        >
                          {{ entries[0] }}
                        </v-btn>                        
                      </v-card-text>
                    </v-card>
                    <!-- <<v-card>
                      <v-card-text class="pa-0"> -->
                        
                    <!-- </v-card-text>
                    </v-card> -->
                  </v-menu>
                </template>
              </v-text-field>
            </v-col>
            <v-col
              cols="12"
              class="pt-0"
            >
              <v-chip
                v-for="term in history"
                :key="term"
                size="x-small"
                :color=" term === dictSearchTerm ? 'primary' : ''"
                @click="dictSearchTerm = term"
              >
                {{ term }}
              </v-chip>
              <a
                v-if="'url' in dict "
                :href="dict.url(dictSearchTerm)"
                target="_blank"
                size="x-small"
                class="pl-1"
              >External link <v-icon
                slot-scope=""
                size="x-small"
                icon="mdi-open-in-new"
              /></a>
            </v-col>
          </v-row>
        </v-container>
        <iframe
          v-if=" 'url' in dict"
          frameborder="0"
          :src="dict.url(dictSearchTerm)"
          height="700"
          style="border-width: 0px; width: 100%; height: 700; display: inline"
        />
      </v-list>
    </v-card-text>
  </v-card>
</template>
