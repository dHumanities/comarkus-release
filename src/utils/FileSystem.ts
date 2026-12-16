type FsHandle = FileSystemFileHandle | FileSystemDirectoryHandle

/** Recursively flatten a File System Access directory handle into browser File objects. */
export async function* getFilesRecursively(
  entry: FsHandle
): AsyncGenerator<File> {
  if (entry.kind === 'file') {
    const file = await entry.getFile()
    if (file !== null) {
      yield file
    }
  } else if (entry.kind === 'directory') {
    // `values()` is part of the experimental FileSystemDirectoryHandle iterator API
    const dir = entry as FileSystemDirectoryHandle & {
      values: () => AsyncIterable<FsHandle>
    }
    for await (const handle of dir.values()) {
      yield* getFilesRecursively(handle)
    }
  }
}
