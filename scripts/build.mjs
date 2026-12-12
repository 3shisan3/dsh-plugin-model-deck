import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
const { build } = createRequire(import.meta.url)(process.env.ESBUILD_PATH || 'esbuild')
const result = await build({ entryPoints: ['ui/main.jsx'], bundle: true, write: false, format: 'cjs', platform: 'browser', external: ['react'], charset: 'utf8', target: 'es2022' })
await writeFile('client.js', [
  '// Built from ui/main.jsx · MIT',
  'window.__ModuleLoader__.load({id: "dsh-plugin-model-deck", factory(require) {',
  'const module = {exports:{}};', result.outputFiles[0].text, 'return module.exports.default;', '}});', ''
].join('\n'))
