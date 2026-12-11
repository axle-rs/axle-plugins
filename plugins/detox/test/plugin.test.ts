import { readFileSync } from 'node:fs'

import { start } from '@axle-rs/plugin/testing'
import { describe, expect, it } from 'vitest'

import { folder } from '../../../testing.ts'
import plugin from '../src/plugin.ts'

const mobile = { name: 'mobile', folder: 'apps/mobile' }
const web = { name: 'web', folder: 'apps/web' }

const tasks = async (files: Record<string, string>, settings = {}) => {
    const axle = await start(plugin, { root: folder(files), settings })
    const found = await axle.tasks([mobile, web])
    await axle.stop()
    return found
}

describe('the Detox plugin', () => {
    it('adds build-e2e and e2e to apps with a Detox config, not cached', async () => {
        const root = folder({ 'yarn.lock': '', 'apps/mobile/.detoxrc.js': 'module.exports = {}' })
        const axle = await start(plugin, { root })
        expect(axle.initialized.watch).toContain('**/.detoxrc.*')
        expect(await axle.tasks([mobile, web])).toEqual([
            {
                project: 'mobile',
                name: 'build-e2e',
                command: 'yarn detox build',
                settings: { cache: false, env: ['DETOX_*'] },
            },
            {
                project: 'mobile',
                name: 'e2e',
                command: 'yarn detox test',
                settings: {
                    cache: false,
                    env: ['DETOX_*'],
                    outputs: ['artifacts/**'],
                    dependsOn: ['build-e2e'],
                },
            },
        ])
        await axle.stop()
    })

    it.each(['.detoxrc', '.detoxrc.json', '.detoxrc.cjs', 'detox.config.js', 'detox.config.json'])(
        'finds the config in %s',
        async (file) => {
            expect(await tasks({ [`apps/mobile/${file}`]: '{}' })).toHaveLength(2)
        },
    )

    it('finds the config under detox in package.json', async () => {
        const manifest = JSON.stringify({ name: 'mobile', detox: { configurations: {} } })
        expect(await tasks({ 'apps/mobile/package.json': manifest })).toHaveLength(2)
        expect(
            await tasks({ 'apps/mobile/package.json': JSON.stringify({ name: 'mobile' }) }),
        ).toEqual([])
    })

    it('caches, renames and leaves out tasks as its settings say', async () => {
        const files = { 'apps/mobile/.detoxrc.json': '{}' }
        const found = await tasks(files, { cache: true, build: false, test: 'test-e2e' })
        expect(found).toEqual([
            {
                project: 'mobile',
                name: 'test-e2e',
                command: 'npx --no -- detox test',
                settings: { cache: true, env: ['DETOX_*'], outputs: ['artifacts/**'] },
            },
        ])
    })

    it('lists every setting it reads in axle-plugin.toml', () => {
        const manifest = readFileSync(new URL('../axle-plugin.toml', import.meta.url), 'utf8')
        expect(manifest).toContain('settings = ["build", "test", "cache"]')
    })

    it('refuses a cache setting that is not true or false', async () => {
        const axle = await start(plugin, {
            root: folder({ 'apps/mobile/.detoxrc.json': '{}' }),
            settings: { cache: 'yes' },
        })
        await expect(axle.tasks([mobile])).rejects.toThrow(
            'the setting cache has to be true or false, not "yes"',
        )
        await axle.stop()
    })
})
