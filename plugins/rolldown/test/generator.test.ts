import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import generate from '../generators/setup/generator.ts'

describe('rolldown:setup', () => {
    it('writes a config for the entry and format, a build script and Rolldown', () => {
        const files = generate({
            variables: { package: 'lib', format: 'cjs', input: 'src/main.ts' },
            projects: [{ name: 'lib', path: 'packages/lib', dependencies: [], type: 'module' }],
            root: '/repository',
            packageManager: 'npm',
            axleVersion: '1.0.0',
        })
        expect(files['rolldown.config.ts']).toBe(`import { defineConfig } from 'rolldown'

export default defineConfig({
    input: 'src/main.ts',
    output: { dir: 'dist', format: 'cjs' },
})
`)
        expect(files['.gitignore']).toBe('dist/\n')
        expect(files['package.json']).toEqual({
            json: { scripts: { build: 'rolldown -c' }, devDependencies: { rolldown: '^1.5.0' } },
        })
    })

    it.each([
        [{ 'package.json': '{ "main": "app.js" }', 'app.js': '' }, 'app.js'],
        [{ 'package.json': '{}', 'src/index.js': '' }, 'src/index.js'],
        [{ 'package.json': '{ "main": "dist/index.js" }', 'src/main.ts': '' }, 'src/main.ts'],
        [{ 'package.json': '{}' }, 'src/index.ts'],
    ])('finds the entry of a package that has no src/index.ts: %j', (files, expected) => {
        const root = mkdtempSync(join(tmpdir(), 'rolldown-'))
        for (const [path, contents] of Object.entries(files)) {
            mkdirSync(join(root, 'packages/api', path, '..'), { recursive: true })
            writeFileSync(join(root, 'packages/api', path), contents)
        }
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
