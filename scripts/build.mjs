// Model Deck 0.7.0 client build.
import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
const { build } = createRequire(import.meta.url)(process.env.ESBUILD_PATH || 'esbuild')
const result = await build({ entryPoints: ['ui/main.jsx'], bundle: true, write: false, format: 'cjs', platform: 'browser', alias: { '@deepseek-ai/dsh-client-ui-primitives': './ui/primitives.jsx' }, external: ['react', 'react-dom', 'react/jsx-runtime'], charset: 'utf8', target: 'es2022' })

// Build the patched subscription UI or fail before overwriting client.js.
const VENDOR_EXTERNALS = ['react', 'react-dom', 'react/jsx-runtime']
const vendor = await build({
  entryPoints: ['vendor/subscriptions/lib/client/index.js'],
  bundle: true, write: false, format: 'cjs', platform: 'browser',
  alias: { '@deepseek-ai/dsh-client-ui-primitives': './ui/primitives.jsx' },
  external: VENDOR_EXTERNALS, charset: 'utf8', target: 'es2022',
})
const vendorFactory = `() => { const module = {exports:{}}; const exports = module.exports;\n${vendor.outputFiles[0].text}\nreturn module.exports; }`

await writeFile('client.js', [
  '// Built from ui/main.jsx · Model Deck 0.7.0 MIT-NC (custom non-commercial; bundled subscriptions remain MIT)',
  'window.__ModuleLoader__.load({id: "dsh-plugin-model-deck", factory(require) {',
  `const loadSubscriptions = ${vendorFactory};`,
  'const module = {exports:{}};', result.outputFiles[0].text, 'return module.exports.default;', '}});', ''
].join('\n'))
