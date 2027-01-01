import { rmSync } from 'node:fs'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { folder, write } from '../../testing.ts'
import { binary, fingerprint, missing } from '../axle.ts'

const program = binary('.').replaceAll('\\', '/')

const checkout = () =>
    folder({
        'Cargo.toml': '',
        [program]: 'axle',
        'npm/plugin/dist/index.js': 'export {}',
        'npm/plugin/dist/index.js.map': '{}',
    })

it("says what a checkout of Axle still needs, and nothing once it's built", () => {
    const root = checkout()
    expect(missing(root)).toBeUndefined()
    rmSync(join(root, 'npm/plugin/dist/index.js'))
    expect(missing(root)).toContain('pnpm --filter @axle-rs/plugin build')
    rmSync(join(root, program))
    expect(missing(root)).toContain('cargo build --release --package axle-cli')
    expect(missing(join(root, 'nowhere'))).toContain('clone https://github.com/axle-rs/axle')
})

it('changes the fingerprint with Axle or the kit, and with nothing else', () => {
    const root = checkout()
    const first = fingerprint(root)
    write(root, { 'README.md': 'new', 'npm/plugin/dist/index.js.map': 'new' })
    expect(fingerprint(root)).toBe(first)
    write(root, { 'npm/plugin/dist/index.js': 'export const a = 1' })
    const second = fingerprint(root)
    expect(second).not.toBe(first)
    write(root, { [program]: 'newer axle' })
    expect(fingerprint(root)).not.toBe(second)
})
