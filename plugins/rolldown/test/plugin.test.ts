import { start } from '@axle-rs/plugin/testing'
import { describe, expect, it } from 'vitest'

import { folder } from '../../../testing.ts'
import plugin from '../src/plugin.ts'

const web = { name: 'web', folder: 'packages/web' }
const docs = { name: 'docs', folder: 'packages/docs' }

const tasks = async (files: Record<string, string>, settings = {}) => {
    const axle = await start(plugin, { root: folder(files), settings })
    const found = await axle.tasks([web, docs])
    await axle.stop()
    return found
}

describe('the Rolldown plugin', () => {
    it('adds build to packages with a Rolldown config', async () => {
        const root = folder({
            'pnpm-lock.yaml': '',
            'packages/web/rolldown.config.ts': "export default { output: { dir: 'lib' } }",
            'packages/docs/rollup.config.mjs': '',
        })
        const axle = await start(plugin, { root })
        expect(axle.initialized.watch).toContain('**/rolldown.config.*')
        expect(await axle.tasks([web, docs])).toEqual([
            {
                project: 'web',
                name: 'build',
                command: 'pnpm exec rolldown --config',
                settings: { outputs: ['lib/**'] },
            },
        ])
        await axle.stop()
    })

    it.each([
        ["export default { input: 'src/index.ts' }", ['dist/**']],
        ["export default { output: { file: 'out/index.js' } }", undefined],
        ["export default { output: { file: 'out/index.js', sourcemap: true } }", undefined],
        ["export default { plugins: [types({ dir: 'types' })] }", undefined],
        [
            "export default { output: { dir: 'lib' }, plugins: [types({ file: 'x.d.ts' })] }",
            undefined,
        ],
        [
            "export default [{ output: { dir: 'esm' } }, { output: { file: 'cjs/index.cjs' } }]",
            undefined,
        ],
        ["export default [{ output: { dir: 'esm' } }, { output: { dir: 'cjs' } }]", undefined],
        ['export default { output: { dir: here } }', undefined],
        ["const dir = 'build'\nexport default { output: { dir } }", undefined],
        ["const file = 'out/index.js'\nexport default { output: { file } }", undefined],
        ["const output = { dir: 'build' }\nexport default { output }", undefined],
        ['export default { ...shared }', undefined],
        ["export default { output: { dir: 'lib', ...shared } }", undefined],
        ["export default [{ output: { dir: 'lib' } }, { output: { format: 'cjs' } }]", undefined],
        ["export default [{ output: { dir: 'lib' } }, { output: { dir: 'lib' } }]", ['lib/**']],
    ])('reads the outputs from %s', async (config, outputs) => {
        const [build] = await tasks({ 'packages/web/rolldown.config.mjs': config })
        expect(build?.settings?.outputs).toEqual(outputs)
    })

    it('takes over rolldown -c and renames the task as its settings say', async () => {
        const found = await tasks(
            {
                'packages/web/rolldown.config.js': '',
                'packages/web/package.json': JSON.stringify({ scripts: { build: 'rolldown -c' } }),
            },
            { build: 'bundle' },
        )
        expect(found.map((task) => task.name)).toEqual(['bundle'])
    })
})
