import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { folder } from '../../../testing.ts'
import generate from '../generators/setup/generator.ts'

describe('rolldown:setup', () => {
    it.each(['rolldown.config', 'tsdown.config'])('stops at every %s', (config) => {
        const manifest = readFileSync(
            new URL('../generators/setup/generator.toml', import.meta.url),
            'utf8',
        )
        for (const extension of ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs']) {
            expect(manifest).toContain(`"${config}.${extension}",`)
        }
    })

    it.each([
        ['esm', 'module', "{ dir: 'dist', format: 'esm' }"],
        ['cjs', 'commonjs', "{ dir: 'dist', format: 'cjs' }"],
        [
            'cjs',
            'module',
            "{\n        dir: 'dist',\n        format: 'cjs',\n        entryFileNames: '[name].cjs',\n        chunkFileNames: '[name].cjs',\n    }",
        ],
    ] as const)(
        'writes a config, a script and Rolldown for %s in a %s package',
        (format, type, output) => {
            const files = generate({
                variables: { package: 'lib', format, input: 'src/main.ts' },
                projects: [{ name: 'lib', path: 'packages/lib', dependencies: [], type }],
                root: '/repository',
                packageManager: 'npm',
                axleVersion: '1.0.0',
            })
            expect(files['rolldown.config.ts']).toBe(`import { defineConfig } from 'rolldown'

export default defineConfig({
    input: 'src/main.ts',
    output: ${output},
})
`)
            expect(files['.gitignore']).toBe('dist/\n')
            expect(files['package.json']).toEqual({
                json: {
                    scripts: { build: 'rolldown -c' },
                    devDependencies: { rolldown: '^1.6.0' },
                },
            })
        },
    )

    it.each([
        [{ 'package.json': '{ "main": "app.js" }', 'app.js': '' }, 'app.js'],
        [{ 'package.json': '\uFEFF{ "main": "app.js" }', 'app.js': '' }, 'app.js'],
        [{ 'package.json': '{}', 'src/index.js': '' }, 'src/index.js'],
        [{ 'package.json': '{ "main": "dist/index.js" }', 'src/main.ts': '' }, 'src/main.ts'],
        [{ 'package.json': '{}' }, 'src/index.ts'],
    ])('finds the entry of a package that has no src/index.ts: %j', (files, expected) => {
        const root = folder(
            Object.fromEntries(
                Object.entries(files).map(([path, contents]) => [`packages/api/${path}`, contents]),
            ),
        )
        const config = generate({
            variables: { package: 'api', format: 'esm', input: 'src/index.ts' },
            projects: [{ name: 'api', path: 'packages/api', dependencies: [], type: 'module' }],
            root,
            packageManager: 'npm',
            axleVersion: '1.0.0',
        })['rolldown.config.ts']
        expect(config).toContain(`input: '${expected}'`)
    })
})
