/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module '*.json' {
  const value: any
  export default value
}

// Third-party packages without type declarations
declare module 'json-editor-vue'
declare module 'vue-deepunref' {
  export function deepUnref<T = unknown>(value: T): T
}
declare module 'cssobj' {
  interface CssObjResult {
    update(): void
    css: string
  }
  export default function cssobj(obj: Record<string, unknown>): CssObjResult
}

// Vue custom directives + global components
declare module 'vue' {
  interface GlobalDirectives {
    vInlineHtml: import('vue').ObjectDirective
  }
}

// File System Access API helpers (browser-only)
interface Window {
  showDirectoryPicker: (options?: {
    mode?: 'read' | 'readwrite'
    startIn?: string
  }) => Promise<FileSystemDirectoryHandle>
}

// Make this file a module so the `declare module 'vue'` block above
// is treated as a module augmentation (not an ambient module replacement).
export {}
