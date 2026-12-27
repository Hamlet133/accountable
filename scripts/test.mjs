// `npm test`: runs every kind of test, even after one fails, and fails if any did.
// The kinds don't depend on each other, so they run at the same time. The speed tests run alone at the end.
import { spawn } from 'node:child_process'
import { bin, frontend, install, python, root } from './shared.mjs'

install()

const node = process.execPath
const pytest = ['-m', 'pytest', '-q', '--color=no']
// These take the longest, so each runs beside the rest. Any other file, new ones included, is among "most files".
const slow = ['test_sample.py', 'test_all_or_nothing.py', 'test_records.py']
const together = [
  ['Types, frontend', node, [bin.tsc, '--noEmit', '-p', 'frontend']],
  ['Types, end to end', node, [bin.tsc, '--noEmit', '-p', 'e2e']],
  ['Backend, most files', python, [...pytest, 'backend/tests', ...[...slow, 'test_speed.py'].map((file) => `--ignore=backend/tests/${file}`)]],
  ...slow.map((file) => [`Backend, ${file}`, python, [...pytest, `backend/tests/${file}`]]),
  ['Frontend', node, [bin.vitest, 'run'], frontend],
  ['End to end', node, [bin.playwright, 'test', '--grep-invert', '@alone', '--output', 'test-results/all']],
]
const alone = [
  ['Speed of the answers', python, [...pytest, 'backend/tests/test_speed.py']],
  ['Speed of the screens', node, [bin.playwright, 'test', '--grep', '@alone', '--output', 'test-results/speed']],
]

function run([name, program, args, cwd = root]) {
  const started = Date.now()
  return new Promise((resolve) => {
    const child = spawn(program, args, { cwd, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1' } })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('error', (error) => (output += error.message))
    child.on('close', (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1)
      console.log(`\n=== ${name}: ${code === 0 ? 'passed' : 'FAILED'} in ${seconds} s ===\n${output.trim()}`)
      resolve([name, code === 0])
    })
  })
}

const results = await Promise.all(together.map(run))
for (const test of alone) results.push(await run(test))

const failed = results.filter(([, passed]) => !passed).map(([name]) => name)
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nEverything passed.')
process.exit(failed.length ? 1 : 0)
