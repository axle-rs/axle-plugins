import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { differences, set } from '../version.ts'

const README = (version: string) =>
    `[plugins.demo]\nsource = "npm:@axle-rs/plugin-demo@${version}"\n`

function repository(files: Record<string, string>) {
    const root = mkdtempSync(join(tmpdir(), 'axle-plugins-version-'))
    for (const [path, text] of Object.entries(files)) {
        mkdirSync(dirname(join(root, path)), { recursive: true })
        writeFileSync(join(root, path), text)
    }
    return root
}

const at = (version: string, plugin = version) =>
    repository({
        'package.json': JSON.stringify({ devDependencies: { '@axle-rs/axle': version } }),
        'pnpm-workspace.yaml': `catalog:\n    '@axle-rs/plugin': ${version}\n`,
        'CHANGELOG.md': `# Changelog\n\n## ${version}\n\nThe first version.\n`,
        'plugins/demo/package.json': JSON.stringify({ name: 'demo', version: plugin }),
        'plugins/demo/README.md': README(plugin),
    })

describe('differences', () => {
    it('finds nothing when everything is at the same version', () => {
        expect(differences(at('0.1.1'))).toEqual([])
    })

    it("lists each place that isn't at Axle's version", () => {
        expect(differences(at('0.1.1', '0.1.0'))).toEqual([
            ['plugins/demo/package.json', '0.1.0'],
            ['plugins/demo/README.md', '0.1.0'],
        ])
    })
})

describe('set', () => {
    it('moves every version and adds a changelog section above the last one', () => {
        const root = at('0.1.1')
        set(root, '0.2.0')
        expect(differences(root)).toEqual([])
        expect(readFileSync(join(root, 'plugins/demo/README.md'), 'utf8')).toBe(README('0.2.0'))
        expect(readFileSync(join(root, 'CHANGELOG.md'), 'utf8')).toBe(
            '# Changelog\n\n## 0.2.0\n\nReleased with [Axle 0.2.0](https://github.com/axle-rs/axle/releases/tag/v0.2.0).\n\n## 0.1.1\n\nThe first version.\n',
        )
    })
})
