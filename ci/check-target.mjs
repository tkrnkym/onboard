import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = p => JSON.parse(readFileSync(p, 'utf8'))
const c = read('wrangler.jsonc')
assert.deepEqual(Object.keys(c).sort(), ['compatibility_date','keep_vars','kv_namespaces','main','name','preview_urls','workers_dev'])
assert.equal(c.name, 'onboard')
assert.equal(c.main, 'worker.mjs')
assert.equal(c.workers_dev, true)
assert.equal(c.preview_urls, false)
assert.equal(c.keep_vars, true)
assert.equal(c.kv_namespaces.length, 1)
const kv = c.kv_namespaces[0]
assert.deepEqual(Object.keys(kv).sort(), ['binding','id'])
assert.equal(kv.binding, 'PRIVATE')
assert.ok(/^[a-f0-9]{32}$/.test(kv.id), 'Expected a valid KV namespace')
assert.equal(read('package.json').devDependencies.wrangler, '4.177.0')
assert.equal(read('node_modules/wrangler/package.json').version, '4.177.0')
console.log('Onboard target checks passed')
