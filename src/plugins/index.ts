/**
 * plugins/index.ts — automatically registered in main.ts
 */
import type { App } from 'vue'
import { loadFonts } from './webfontloader'
import vuetify from './vuetify'
import pinia from '../store'
import router from '../router'

export function registerPlugins(app: App): void {
  loadFonts()
  app.use(vuetify).use(pinia).use(router)
}
