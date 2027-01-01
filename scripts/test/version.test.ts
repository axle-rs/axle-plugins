import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { folder, write } from '../../testing.ts'
import { differences, set } from '../version.ts'

const README = (version: string) =>
    `[plugins.demo]\nsource = "npm:@axle-rs/plugin-demo@${version}"\n`

const at = (version: string, plugin = version) =>
    folder({
        'axle/npm/axle/package.json': JSON.stringify({ version }),
        'pnpm-workspace.yaml': `catalog:\n    '@axle-rs/plugin': ${version}\n`,
        'CHANGELOG.md': `# Changelog\n\n## ${version}\n\nThe first version.\n`,
        'plugins/demo/package.json': JSON.stringify({ name: 'demo', version: plugin }),
        'plugins/demo/README.md': README(plugin),
    })

describe('differences', () => {
    it('finds nothing when everything is at the same version', () => {
        const root = at('0.1.1')
        expect(differences(root, join(root, 'axle'))).toEqual([])
    })

    it("lists each place that isn't at Axle's version", () => {
        const root = at('0.1.1', '0.1.0')
        expect(differences(root, join(root, 'axle'))).toEqual([
            ['plugins/demo/package.json', '0.1.0'],
            ['plugins/demo/README.md', '0.1.0'],
        ])
    })
})

describe('set', () => {
    it('moves every version and adds a changelog section above the last one', () => {
        const root = at('0.1.1')
        set(root, '0.2.0')
        write(root, { 'axle/npm/axle/package.json': JSON.stringify({ version: '0.2.0' }) })
        expect(differences(root, join(root, 'axle'))).toEqual([])
        expect(readFileSync(join(root, 'plugins/demo/README.md'), 'utf8')).toBe(README('0.2.0'))
        expect(readFileSync(join(root, 'CHANGELOG.md'), 'utf8')).toBe(
            '# Changelog\n\n## 0.2.0\n\nReleased with [Axle 0.2.0](https://github.com/axle-rs/axle/releases/tag/v0.2.0).\n\n## 0.1.1\n\nThe first version.\n',
        )
    })
})
