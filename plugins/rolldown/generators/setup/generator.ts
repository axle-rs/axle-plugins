import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { GeneratedFiles, GeneratorInput } from '@axle-rs/plugin/generators'

interface Variables {
    package: string
    format: 'esm' | 'cjs'
    input: string
}

const CJS = `{
        dir: 'dist',
        format: 'cjs',
        entryFileNames: '[name].cjs',
        chunkFileNames: '[name].cjs',
    }`
const DEFAULT = 'src/index.ts'

const ENTRIES = [
    DEFAULT,
    'src/index.mts',
    'src/index.js',
    'src/index.mjs',
    'src/main.ts',
    'src/main.js',
    'index.ts',
    'index.js',
    'app.ts',
    'app.js',
]

const quoted = (text: string) =>
    text.includes("'") ? JSON.stringify(text) : `'${text.replaceAll('\\', '\\\\')}'`

const main = (folder: string): string | undefined => {
    const manifest = join(folder, 'package.json')
    if (!existsSync(manifest)) return undefined
    const text = readFileSync(manifest, 'utf8').replace(/^\uFEFF/, '')
    const { main: path } = JSON.parse(text) as { main?: unknown }
    if (typeof path !== 'string') return undefined
    const relative = path.replace(/^\.\//, '')
    return relative.startsWith('dist/') || !existsSync(join(folder, relative))
        ? undefined
        : relative
}

export function entry(folder: string): string {
    if (existsSync(join(folder, DEFAULT))) return DEFAULT
    return main(folder) ?? ENTRIES.find((path) => existsSync(join(folder, path))) ?? DEFAULT
}

export default function generate({
    variables,
    projects,
    root,
}: GeneratorInput<Variables>): GeneratedFiles {
    const { format } = variables
    const project = projects.find((each) => each.name === variables.package)
    const input =
        variables.input === DEFAULT && project !== undefined
            ? entry(join(root, project.path))
            : variables.input
    const output =
        format === 'cjs' && project?.type === 'module'
            ? CJS
            : `{ dir: 'dist', format: '${format}' }`
    return {
        'rolldown.config.ts': `import { defineConfig } from 'rolldown'

export default defineConfig({
    input: ${quoted(input)},
    output: ${output},
})
`,
        '.gitignore': 'dist/\n',
        'package.json': {
            json: {
                scripts: { build: 'rolldown -c' },
                devDependencies: { rolldown: '^1.6.0' },
            },
        },
    }
}
