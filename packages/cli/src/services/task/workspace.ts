import { createHash } from "node:crypto"
import { lstatSync, realpathSync } from "node:fs"
import { dirname, join } from "node:path"

export function taskPath(root: string, file: string) {
  const path = join(root, file)
  for (const entry of [dirname(path), path]) {
    const stat = lstatSync(entry, { throwIfNoEntry: false })
    if (!stat) continue
    if (entry === path ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())
      throw new Error("Use a regular task file in a local .arx directory.")
  }
  return path
}

export function approval(cwd: string, commands: string[]) {
  return createHash("sha256").update(JSON.stringify([realpathSync(cwd), commands])).digest("hex")
}
