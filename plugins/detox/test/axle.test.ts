import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, it } from 'vitest'

import { axle, build, repository, statuses, tool } from '../../../testing.ts'

const DETOX = `const { appendFileSync } = require('node:fs')
const command = process.argv[2]
if (command !== 'build' && command !== 'test') {
    console.error('unexpected arguments: ' + process.argv.slice(2).join(' '))
    process.exit(1)
}
appendFileSync('ran.txt', command + '\\n')
console.log('detox ' + command)
`

it('builds the app before testing it, and tests again on every run', () => {
    const plugin = build(fileURLToPath(new URL('..', import.meta.url)))
    const root = repository({
        ...tool('detox', DETOX),
        'axle.toml': `[plugins.detox]\nsource = "${plugin}"\n`,
        'packages/mobile/package.json': JSON.stringify({
            name: 'mobile',
            devDependencies: { detox: 'file:../../tools/detox' },
        }),
        'packages/mobile/.detoxrc.js': 'module.exports = { configurations: {} }\n',
        'packages/mobile/.gitignore': 'ran.txt\n',
    })
    const first = axle(root, ['run', 'e2e', '--json'])
    expect(first.status).toBe(0)
    expect(statuses(first)).toEqual([
        ['mobile#build-e2e', 'passed'],
        ['mobile#e2e', 'passed'],
    ])
    expect(statuses(axle(root, ['run', 'e2e', '--json']))).toEqual([
        ['mobile#build-e2e', 'passed'],
        ['mobile#e2e', 'passed'],
    ])
    expect(readFileSync(join(root, 'packages/mobile/ran.txt'), 'utf8')).toBe(
        'build\ntest\nbuild\ntest\n',
    )
}, 120_000)
