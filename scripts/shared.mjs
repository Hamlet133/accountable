// Shared by the three commands. Uses only what Node.js includes, because `npm run dev` has to work
// before anything is installed.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = dirname(dirname(fileURLToPath(import.meta.url)))
export const windows = process.platform === 'win32'
export const frontend = join(root, 'frontend')
export const python = join(root, '.venv', windows ? 'Scripts/python.exe' : 'bin/python')
export const bin = {
  vite: join(root, 'node_modules/vite/bin/vite.js'),
  vitest: join(root, 'node_modules/vitest/vitest.mjs'),
  tsc: join(root, 'node_modules/typescript/bin/tsc'),
  playwright: join(root, 'node_modules/@playwright/test/cli.js'),
}

/** Stop with a message a person can act on. */
export function stop(message) {
  console.error(`\n${message}\n`)
  process.exit(1)
}

export function checkNode() {
  const major = Number(process.versions.node.split('.')[0])
  if (major < 24) {
    stop(`Accountable needs Node.js 24 or later, and this is ${process.versions.node}.\nInstall the current LTS version from https://nodejs.org, then try again.`)
  }
}

function findUv() {
  const name = windows ? 'uv.exe' : 'uv'
  const places = ['uv', join(homedir(), '.local/bin', name), join(homedir(), '.cargo/bin', name)]
  const found = places.find((place) => spawnSync(place, ['--version'], { stdio: 'ignore' }).status === 0)
  if (!found) {
    stop(`Accountable needs uv, which wasn't found on this computer.\nInstall it from https://docs.astral.sh/uv, open a new terminal, then try again.`)
  }
  return found
}

const run = (program, args, options = {}) =>
  spawnSync(program, args, { cwd: root, stdio: 'inherit', ...options }).status === 0

// What was installed last, so that later starts need no internet and lose no time.
const fingerprint = (...files) => {
  const hash = createHash('sha256')
  for (const file of files) hash.update(readFileSync(join(root, file)))
  return hash.digest('hex')
}
const same = (marker, value) => existsSync(marker) && readFileSync(marker, 'utf8') === value

function installFrontend() {
  const marker = join(root, 'node_modules/.accountable')
  const wanted = fingerprint('package-lock.json', 'package.json', 'frontend/package.json')
  if (same(marker, wanted)) return
  console.log('Getting what the screens need. This happens once and needs the internet.')
  const args = [existsSync(join(root, 'node_modules')) ? 'install' : 'ci', '--no-audit', '--no-fund']
  // npm says where it is when it runs a script. Starting npm.cmd directly isn't allowed on Windows.
  const npm = process.env.npm_execpath
  const done = npm ? run(process.execPath, [npm, ...args]) : run(`npm ${args.join(' ')}`, [], { shell: true })
  if (!done) stop(`The frontend's packages couldn't be installed. Check the internet connection, then try again.`)
  writeFileSync(marker, wanted)
}

function installBackend() {
  const marker = join(root, '.venv/.accountable')
  const wanted = fingerprint('uv.lock', 'pyproject.toml', '.python-version')
  if (same(marker, wanted) && existsSync(python)) return
  console.log('Getting what the backend needs. This happens once and needs the internet.')
  const uv = findUv()
  const args = ['sync', '--frozen']
  if (!run(uv, args, { stdio: 'ignore' })) {
    // Some antivirus programs check secure traffic with a certificate that the system trusts and uv doesn't
    // look for. This uses the system's list, for this command only. Certificates are still checked.
    console.log("Still working on it, now with this computer's own list of certificates.")
    const env = { ...process.env, UV_NATIVE_TLS: '1' }
    delete env.SSL_CERT_FILE
    if (!run(uv, args, { env })) stop(`The backend's packages couldn't be installed. Check the internet connection, then try again.`)
  }
  writeFileSync(marker, wanted)
}

export function install() {
  checkNode()
  installFrontend()
  installBackend()
}

/** Start a program and keep going. Never through a shell, so stopping it stops the program itself. */
export function start(program, args, options = {}) {
  return spawn(program, args, { cwd: root, stdio: 'inherit', ...options })
}

/** Stop a program and everything it started. */
export function stopTree(child) {
  if (child.exitCode !== null || child.signalCode !== null) return
  if (windows) spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else child.kill('SIGTERM')
}
