<script setup lang="ts">
// @ts-nocheck - DnD drop payload types are migrated incrementally.
// DustBin.vue provides the drop action for a relation and pins or removes dropped items.
import Container from "@/components/ElementContainer.vue";
import { useDrop } from "vue3-dnd";
import { computed, unref, ref, watch, toRaw } from "vue";
import { toRefs } from "@vueuse/core";

const props = defineProps([
  "accept",
  "lastDroppedItem",
  "onDrop",
  "rule",
  "showPin",
  "nested"
]);

const emit = defineEmits(["remove", "togglePin", "changeType"]);

const showTypes = ref(false);
const relations = ref({})
const category = ref('')

watch(
  () => props.rule,
  (newValue, oldValue) => {
    console.log(newValue, oldValue);
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
  { deep: true }
);

watch(
  () => props.accept,
  (newValue, oldValue) => {
    console.log("accept", newValue, oldValue);
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
  { deep: true }
);
watch(
  ()=>props.lastDroppedItem,
  (newValue, oldValue) => {
    console.log("accept", newValue, oldValue);
    // Note: `newValue` will be equal to `oldValue` here
    // *unless* state.someObject has been replaced
  },
  { deep: true }
);

const [collect, drop] = useDrop({
  accept: props.accept,
  drop: function(_item, monitor) {
    const isOverCurrent = monitor.isOver({ shallow: true })
    if (isOverCurrent) {
      props.onDrop(_item)
    }
    // console.log(_item, props.rule, didDrop, isOverCurrent)
    // hasDropped.value = true
    // hasDroppedOnChild.value = didDrop
  },
  collect: (monitor) => ({
    isOver: monitor.isOver(),
    canDrop: monitor.canDrop(),
    getItem: monitor.getItem(),
    isOverCurrent: monitor.isOver({ shallow: true }),
  }),
});

const {
  canDrop,
  // isOverCurrent,
  // getItem
  // isOver
} = toRefs(collect);
const isActive = computed(() => unref(canDrop));
// const isActive = computed(() => canDrop));
function remove(item) {
  console.log(item)
  emit("remove", item);
  // console.log(item)
}

function togglePin(item) {
  // console.log('emit togglePin ')
  emit("togglePin", item);
}

function toggleShowType() {
  showTypes.value = !showTypes.value;
}

// function changeType(item, tyoe) {
//   console.log(item);
// }


function addEventImpt(){
  // console.log(props.rule)
  // console.log(relations,'addEventImpt')
  let temp = toRaw({...relations.value})
  relations.value = {}
  Object.values(temp).forEach(x => {
      x.forEach(y => {
        console.log(y)
        delete y.pin
      })
      })
  console.log(temp)
  props.onDrop(temp)
  
}

function updateEventImpt() {
  console.log('updateEventImpt')
}

function delEventImpt() {
  console.log('delEventImpt')
}

function cancelEventImpt(){
  console.log('cancelEventImpt')
}

// const dropped = function(item){
//   console.log(item)
//   // droppedItem.value = item
// }
</script>

<template>
  <div
    v-if="
      isActive ||
        !props.rule.isOptional ||
        (props.lastDroppedItem && props.lastDroppedItem.length > 0) ||
        Object.values(relations).flat().length > 0
    "
    :ref="drop"
    role="Dustbin"
    data-testid="dustbin"
  >
    <v-card
      class="mx-auto"
      :variant="isActive ? 'tonal' : 'outlined'"
    >
      <v-card-item class="pa-1">
        <div>
          <div class="text-h10 mb-1">
            {{ props.rule.displayName }}
            <v-tooltip
              activator="parent"
              location="top"
            >
              {{
                `accepts: ${accept.join(", ")}`
              }}
            </v-tooltip>
          </div>
          <div v-if="props.lastDroppedItem && props.lastDroppedItem.length > 0">
            <template
              v-for="(item, j) in props.lastDroppedItem"
              :key="`${item.markus_id}-${j}`"
            >           
              <v-chip
                class="ma-2 wrap-balance"
                color="primary"
                label
                closable                
                @click:close="
                  remove(item);
                  chip = false;
                "
              >
                <!-- {{item.pin}}{{ item.id }} -->
                <v-icon
                  v-if="props.showPin"
                  start
                  :icon="item.pin ? 'mdi-pin' : 'mdi-pin-outline'"
                  @click="togglePin(item)"
                />
                {{ 'id' in item ?item.text : Object.values(item).map(x => x.map(y => y.text).join(',')).join(',') }}                
                <!-- {{ props.rule.allowDataTypes }} -->
                <v-icon
                  v-if="
                    props.rule.allowDataTypes &&
                      ((Array.isArray(props.rule.allowDataTypes) && props.rule.allowDataTypes.length > 0) || (!Array.isArray(props.rule.allowDataTypes) && Object.keys(props.rule.allowDataTypes).length > 0))
                      && 'id' in item
                  "
                  end
                  icon="mdi-menu-down"
                  @click="toggleShowType"
                />
                <v-select
                  v-if="showTypes && 'id' in item && !Array.isArray(props.rule.allowDataTypes) && Object.keys(props.rule.allowDataTypes).length > 0"
                  v-model="category"
                  :items="Object.keys(props.rule.allowDataTypes)"
                  density="compact"
                />
                <v-select
                  v-if="showTypes && 'id' in item && !Array.isArray(props.rule.allowDataTypes) && props.rule.allowDataTypes[category] && props.rule.allowDataTypes[category].length > 0"
                  v-model="item.type"
                  :items="props.rule.allowDataTypes[category]"
                  density="compact"
                />
                <v-select
                  v-if="showTypes && 'id' in item && Array.isArray(props.rule.allowDataTypes)"
                  v-model="item.type"
                  :items="props.rule.allowDataTypes"
                  density="compact"
                />
              </v-chip>
            </template>
          </div>
          <!-- <div v-else>
            {{ `accepts: ${accept.join(", ")}` }}
          </div> -->
          <!-- {{props.rule.nestedSchema.length > 0}} -->
          <Container
            v-if="props.rule.nestedSchema.length > 0"
            v-model="relations"
            :rule="props.rule.nestedSchema"
            :edit-event-index="-1"
            @add-event="addEventImpt"
            @update-event="updateEventImpt"
            @cancel-event="cancelEventImpt"
            @del-event="delEventImpt"
          />
        <!-- {{props.rule.nestedSchema.length > 0}} -->
          <!-- {{ props.rule?.nestedSchema?.length }} -->
        </div>
      </v-card-item>
    </v-card>
  </div>
</template>
<style scoped>
.wrap-balance {
  text-wrap: balance;
  --v-chip-height: null;
}
</style>
