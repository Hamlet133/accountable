// `npm test`: runs every kind of test, even after one fails, and fails if any did.
// The quick kinds run at the same time. The browser tests come after them, four files at once: with everything together,
// the computer has more to do than it can, and the whole run takes longer. The speed tests run alone at the end.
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
]
const inTurn = [
  ['End to end', node, [bin.playwright, 'test', '--grep-invert', '@alone', '--output', 'test-results/all']],
  ['Speed of the answers', python, [...pytest, 'backend/tests/test_speed.py']],
  ['Speed of the screens', node, [bin.playwright, 'test', '--grep', '@alone', '--output', 'test-results/speed']],
]

/** Each kind of test ends with a line such as "2 failed, 34 passed". Types are checked as a whole, without a count. */
function tally(output) {
  const number = (word) => Number([...output.matchAll(new RegExp(`(\\d+) ${word}\\b`, 'g'))].at(-1)?.[1] ?? 0)
  return { passed: number('passed'), failed: number('failed'), notRun: number('did not run') }
}

function run([name, program, args, cwd = root]) {
  const started = Date.now()
  return new Promise((resolve) => {
    const child = spawn(program, args, { cwd, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: undefined } })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('error', (error) => (output += error.message))
    child.on('close', (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(1)
      console.log(`\n=== ${name}: ${code === 0 ? 'passed' : 'FAILED'} in ${seconds} s ===\n${output.trim()}`)
      resolve({ name, passed: code === 0, seconds, tests: tally(output) })
    })
  })
}

const began = Date.now()
const results = await Promise.all(together.map(run))
for (const test of inTurn) results.push(await run(test))

const line = (name, status, passed, failed, notRun, seconds) =>
  `${name.padEnd(32)}${status.padEnd(9)}${String(passed).padStart(7)}${String(failed).padStart(8)}${String(notRun).padStart(9)}${String(seconds).padStart(10)}`
const total = (what) => results.reduce((sum, { tests }) => sum + tests[what], 0)
console.log(`\n${line('', 'Status', 'Passed', 'Failed', 'Not run', 'Seconds')}`)
for (const { name, passed, seconds, tests } of results) {
  const counted = tests.passed + tests.failed > 0
  console.log(line(name, passed ? 'passed' : 'FAILED', counted ? tests.passed : '-', counted ? tests.failed : '-', counted ? tests.notRun : '-', seconds))
}
console.log(line('All tests', '', total('passed'), total('failed'), total('notRun'), ((Date.now() - began) / 1000).toFixed(1)))

const failed = results.filter(({ passed }) => !passed).map(({ name }) => name)
console.log(failed.length ? `\nFailed: ${failed.join(', ')}. The output above says why.` : '\nEverything passed.')
process.exit(failed.length ? 1 : 0)
