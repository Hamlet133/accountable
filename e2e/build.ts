import { spawnSync } from 'node:child_process'
import { bin, frontend } from '../scripts/shared.mjs'

/** Builds the screens once, before the tests. Each test file's backend serves this copy. */
export default function build() {
  const done = spawnSync(process.execPath, [bin.vite, 'build', '--logLevel', 'warn'], { cwd: frontend, stdio: 'inherit' })
  if (done.status !== 0) throw new Error("The frontend didn't build")
}
