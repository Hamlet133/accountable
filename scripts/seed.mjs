// `npm run seed`: resets the data to the sample data. The backend asks first and keeps a copy.
import { install, python, start } from './shared.mjs'

install()
start(python, ['-m', 'app.seed', ...process.argv.slice(2)], { env: { ...process.env, PYTHONPATH: 'backend' } })
  .on('exit', (code) => process.exit(code ?? 1))
