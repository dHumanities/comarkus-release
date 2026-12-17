<script setup lang="ts">
  import { ref, mergeProps } from "vue"
  import {copyToClipboard} from "@/assets/utils"
  const infoDialog = ref(false)
</script>
<template>
  <v-dialog
    v-model="infoDialog"
    fullscreen
    :scrim="false"
    transition="dialog-bottom-transition"
  >
    <template #activator="{ props: dialog }">
      <v-tooltip text="Info">
        <template #activator="{ props: tooltip }">
          <v-btn
            class="d-block text-center mx-auto mt-4"
            color="grey-darken-1"
            size="36"
            icon="mdi-information-variant"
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
          @click="infoDialog = false;"
        >
          <v-icon>mdi-close</v-icon>
        </v-btn>
        <v-toolbar-title>Info and Links</v-toolbar-title>
        <!-- <v-spacer></v-spacer>
        <v-toolbar-items>
          <v-btn variant="text" @click="saveEvents"> Save </v-btn>
        </v-toolbar-items> -->
      </v-toolbar>
      <v-list
        lines="two"
        subheader
        density="compact"
      >
        <v-list-subheader>How to cite COMARKUS:</v-list-subheader>
        <v-list-item
          subtitle="Hilde De Weerdt, Hou Ieong (Brent) Ho, Sander Molenaar. COMARKUS: Contextual Annotation in X-MARKUS. 2024. comarkus.xmarkus.org"
          title="Platform:"
          link
          @click="copyToClipboard('Hilde De Weerdt, Hou Ieong (Brent) Ho, Sander Molenaar. COMARKUS: Contextual Annotation in X-MARKUS. 2024. comarkus.xmarkus.org');"
        />
        <v-list-item
          subtitle="Hou Ieong (Brent) Ho. COMARKUS: Contextual Annotation in X-MARKUS. 2024. https://github.com/dHumanities/comarkus-release"
          title="Code"
          link
          @click="copyToClipboard('Hou Ieong (Brent) Ho. COMARKUS: Contextual Annotation in X-MARKUS. 2024. https://github.com/dHumanities/comarkus-release');"
        />
        <v-list-item
          subtitle="Hilde De Weerdt and Sander Molenaar. Instructions for Contextual Annotation in X-MARKUS. 2024. comarkus.xmarkus.org"
          title="Instructions (pdf)"
          link
          href="/pdf/Hilde%20De%20Weerdt%20and%20Sander%20Molenaar.%20Instructions%20for%20Contextual%20Annotation%20in%20X-MARKUS.pdf"
          download="Hilde De Weerdt and Sander Molenaar. Instructions for Contextual Annotation in X-MARKUS.pdf"
          @click="copyToClipboard('Hilde De Weerdt and Sander Molenaar. Instructions for Contextual Annotation in X-MARKUS. 2024. comarkus.xmarkus.org');"
        />
        <v-divider />
        <v-list-subheader>Links to other X-MARKUS services:</v-list-subheader>
        <v-list-item
          subtitle="Entity markup in X-MARKUS (formerly MARKUS)"
          title="ENTMARKUS"
          link
          href="https://dh.chinese-empires.eu/markus/beta"
          target="_blank"
        />
        <v-list-item
          subtitle="Image Annotation in X-MARKUS"
          title="IMMARKUS"
          link
          href="https://immarkus.xmarkus.org"
          target="_blank"
        />
      </v-list>
    </v-card>
  </v-dialog>
</template>