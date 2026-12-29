import { readFileSync } from 'node:fs'
import semver from 'semver'

const manifest = path => JSON.parse(readFileSync(path + '/package.json', 'utf8'))
const plugin = manifest('.')
const host = manifest('node_modules/@deepseek-ai/dsh')
function check(id, actual, range) {
  console.log(id, actual, 'expected', range)
  if (!semver.satisfies(actual, range, { includePrerelease: true })) {
    throw Error(`Unsupported ${id} ${actual}: expected ${range}`)
  }
}
check(host.name, host.version, plugin.engines.dsh)
if (host.engines?.node) check('node', process.version, host.engines.node)
for (const [id, range] of Object.entries(plugin.peerDependencies)) {
  check(id, manifest('node_modules/' + id).version, range)
}
