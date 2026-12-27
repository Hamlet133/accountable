// `npm run dev`: installs what's missing, starts both halves, prints the address, and stops both together.
import { watch } from 'node:fs'
import { connect } from 'node:net'
import { join } from 'node:path'
import { bin, frontend, install, python, root, start, stop, stopTree } from './shared.mjs'

const HOST = '127.0.0.1'
const backendPort = Number(process.env.ACCOUNTABLE_PORT ?? 8000)
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173)
const address = `http://${HOST}:${webPort}`

const taken = (port) =>
  new Promise((resolve) => {
    const socket = connect({ port, host: HOST })
    socket.once('connect', () => { socket.destroy(); resolve(true) })
    socket.once('error', () => resolve(false))
  })

for (const port of [webPort, backendPort]) {
  if (await taken(port)) {
    stop(`Port ${port} on this computer is already in use, so Accountable can't start.\nIf Accountable is already running, open ${address}, or stop it first.\nOtherwise close the program that uses port ${port}, then try again.`)
  }
}

install()

const env = { ...process.env, PYTHONPATH: 'backend', ACCOUNTABLE_PORT: String(backendPort), ACCOUNTABLE_WEB_PORT: String(webPort) }
// Vite allows one copy for each project. The tests start one of their own, with a cache of its own, so they also
// run while the app is open.
const besideAnother = Boolean(process.env.ACCOUNTABLE_VITE_CACHE)
const startBackend = () => start(python, ['-m', 'app.main'], { env })
let backend = startBackend()
const web = start(process.execPath, [bin.vite, '--logLevel', 'warn', ...(besideAnother ? ['--bypass-lock'] : [])], { env, cwd: frontend })

let stopping = false
function finish(code) {
  if (stopping) return
  stopping = true
  // Ctrl+C reaches both halves as well. Give them a moment to close by themselves, then make sure.
  const left = () => [backend, web].filter((child) => child.exitCode === null && child.signalCode === null)
  const started = Date.now()
  const wait = setInterval(() => {
    if (left().length && Date.now() - started < 3000) return
    clearInterval(wait)
    left().forEach(stopTree)
    process.exit(code)
  }, 50)
}
process.on('SIGINT', () => finish(0))
const stopNow = (code) => { [backend, web].forEach(stopTree); finish(code) }
process.on('SIGTERM', () => stopNow(0))
process.on('SIGHUP', () => stopNow(0))
function partStopped() {
  if (stopping) return
  console.error('\nPart of Accountable stopped, so the rest is stopping too. The lines above say why.\n')
  stopNow(1)
}
backend.on('exit', partStopped)
web.on('exit', partStopped)

// A change to the backend's code starts the backend again. (Vite does the same for the frontend by itself.)
let timer
watch(join(root, 'backend', 'app'), { recursive: true }, (_, file) => {
  if (stopping || !file?.endsWith('.py')) return
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (stopping) return
    const old = backend
    old.off('exit', partStopped)
    const next = () => {
      if (stopping) return
      console.log('The backend has changed, so it starts again.')
      const started = startBackend()
      backend = started
      // A mistake in the code is no reason to stop everything: the next change may put it right.
      started.on('exit', () => { if (!stopping && backend === started) console.error('\nThe backend stopped. It starts again when its code changes.\n') })
    }
    if (old.exitCode !== null || old.signalCode !== null) return next()
    old.once('exit', next)
    stopTree(old)
  }, 300)
})

const answers = async (url) => {
  try { return (await fetch(url)).ok } catch { return false }
}
while (!stopping) {
  // The backend itself first: asking through Vite too early fills the terminal with errors.
  if ((await answers(`http://${HOST}:${backendPort}/api/health`)) && (await answers(address))) {
    console.log(`\nAccountable is running. Open ${address}\nPress Ctrl+C here to stop it.\n`)
    break
  }
  await new Promise((resolve) => setTimeout(resolve, 200))
}
