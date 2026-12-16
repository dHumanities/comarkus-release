import { ref, type Ref } from 'vue'
import { getFilesRecursively } from '@/utils/FileSystem'

/** Minimal type for the experimental permission API on FS handles. */
type PermissionAwareHandle = FileSystemHandle & {
  queryPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>
  requestPermission?: (opts: { mode: 'read' | 'readwrite' }) => Promise<PermissionState>
}

/**
 * Ensure we still have readwrite permission on the directory handle.
 * Browsers may downgrade permission between page loads or after a long idle.
 * Throws a clear error if the user denies the prompt.
 */
async function ensureReadWritePermission(
  handle: FileSystemDirectoryHandle | null
): Promise<void> {
  if (!handle) throw new Error('No workspace directory selected')
  const h = handle as PermissionAwareHandle
  if (typeof h.queryPermission !== 'function') return // older browsers: assume OK
  const opts = { mode: 'readwrite' as const }
  if ((await h.queryPermission(opts)) === 'granted') return
  if (typeof h.requestPermission === 'function') {
    if ((await h.requestPermission(opts)) === 'granted') return
  }
  throw new Error(
    'Read/write permission for the workspace folder was denied. Re-open the folder to grant access.'
  )
}

/**
 * File I/O composable for the workspace directory.
 *
 * Owns the directory handle obtained from `showDirectoryPicker()` and the
 * flat list of files inside it. Provides safe save/read helpers and a
 * "create if missing" initializer for JSON config files.
 *
 * Usage:
 * ```ts
 * const { homeHandle, allFiles, openWorkspace, saveTextToFile } = useFileIO()
 * ```
 */
export function useFileIO() {
  const homeHandle: Ref<FileSystemDirectoryHandle | null> = ref(null)
  const allFiles: Ref<File[]> = ref([])

  function getFileByName(name: string): File | null {
    return allFiles.value.find((f) => f.name === name) ?? null
  }

  function readFileAsText(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsText(file)
    })
  }

  async function readAllFiles(files: File[]): Promise<string[]> {
    return Promise.all(files.map((f) => readFileAsText(f)))
  }

  async function refreshWorkspace(): Promise<void> {
    if (!homeHandle.value) return
    const next: File[] = []
    for await (const file of getFilesRecursively(homeHandle.value)) {
      next.push(file)
    }
    allFiles.value = next
  }

  async function saveTextToFile(
    fileName: string,
    text: string,
    autoUpdate = true
  ): Promise<void> {
    if (!homeHandle.value) {
      throw new Error('No workspace directory selected')
    }
    await ensureReadWritePermission(homeHandle.value)
    let writableStream: FileSystemWritableFileStream | null = null
    try {
      const draftHandle = await homeHandle.value.getFileHandle(fileName, {
        create: true,
      })
      writableStream = await draftHandle.createWritable()
      await writableStream.write(new Blob([text]))
      await writableStream.close()
      writableStream = null
    } catch (err) {
      // Make sure we don't leave a dangling writable on failure.
      try {
        await writableStream?.abort()
      } catch {
        /* ignore */
      }
      if (err instanceof DOMException && err.name === 'NoModificationAllowedError') {
        throw new Error(
          `Cannot write "${fileName}". The browser denied the write request — ` +
            `the file or folder may be read-only, on a restricted path, or the ` +
            `write permission was revoked. Try re-opening the workspace folder.`
        )
      }
      throw err
    }
    if (autoUpdate) {
      await refreshWorkspace()
    }
  }

  async function saveJSONToFile(
    fileName: string,
    jsonObj: unknown,
    autoUpdate = true
  ): Promise<void> {
    await saveTextToFile(fileName, JSON.stringify(jsonObj, null), autoUpdate)
  }

  async function ensureJSONFile(
    fileName: string,
    defaultValue: unknown,
    autoUpdate = true
  ): Promise<void> {
    if (getFileByName(fileName) == null) {
      await saveJSONToFile(fileName, defaultValue, autoUpdate)
    }
  }

  async function readJSONFile<T = unknown>(fileName: string): Promise<T> {
    const file = getFileByName(fileName)
    if (!file) {
      throw new Error(`File not found in workspace: ${fileName}`)
    }
    return JSON.parse(await readFileAsText(file)) as T
  }

  async function openWorkspace(): Promise<void> {
    // `showDirectoryPicker` is part of the File System Access API.
    const picker = (
      window as unknown as {
        showDirectoryPicker: (opts?: {
          mode?: 'read' | 'readwrite'
        }) => Promise<FileSystemDirectoryHandle>
      }
    ).showDirectoryPicker
    homeHandle.value = await picker({ mode: 'readwrite' })
    await refreshWorkspace()
  }

  return {
    homeHandle,
    allFiles,
    openWorkspace,
    refreshWorkspace,
    getFileByName,
    readFileAsText,
    readAllFiles,
    readJSONFile,
    saveTextToFile,
    saveJSONToFile,
    ensureJSONFile,
  }
}
