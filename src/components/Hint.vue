<script setup lang="ts">
const props = defineProps<{ selectedText?: string }>()
import { sanitizeHtml } from '@/utils/htmlSanitizer'
</script>
<template>
  <pre
    class="markusDoc"
  ><pre v-html="sanitizeHtml(props.selectedText || '')" /></pre>
</template>
