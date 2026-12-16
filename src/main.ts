/**
 * main.ts — bootstraps Vuetify and other plugins, then mounts the app.
 */
import { createApp, type FunctionDirective } from 'vue'
import App from './App.vue'
import MarkusDoc from '@/components/MarkusDoc.vue'
import { registerPlugins } from '@/plugins'

type InlineHtmlEl = HTMLElement & {
  content?: DocumentFragment & { firstChild: HTMLElement | null }
}

/**
 * Custom Vue directive that unwraps a rendered span so only MARKUS markup
 * and text nodes remain in the document, preserving entity attributes.
 */
const inlineHtml: FunctionDirective<InlineHtmlEl> = (el) => {
  if (!el) return

  const isTemplate = el.tagName.toLowerCase() === 'span'
  const content = (isTemplate ? el.content : el) as HTMLElement | null
  if (!content) return

  if (content.children.length === 1) {
    Array.from(el.attributes).forEach((attr: Attr) =>
      (content.firstChild as HTMLElement | null)?.setAttribute(
        attr.name,
        attr.value
      )
    )
  }

  if (isTemplate && el.content) {
    el.replaceWith(el.content as unknown as Node)
  } else {
    el.replaceWith(...Array.from(el.children))
  }
}

const app = createApp(App).directive('inline-html', inlineHtml)
app.component('MarkusDoc', MarkusDoc)
registerPlugins(app)
app.mount('#app')
