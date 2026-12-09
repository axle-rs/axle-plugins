import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const KIT = /^(\s*'@axle-rs\/plugin':\s*)(\S+)\s*$/m
const SOURCE = /(npm:@axle-rs\/plugin-[a-z0-9-]+@)(\d+\.\d+\.\d+\S*?)(")/g
const VERSION = /^\d+\.\d+\.\d+$/

interface Manifest {
    version?: string
    devDependencies?: Record<string, string>
}

export type Found = [where: string, version: string | undefined]

const files = (root: string) => {
    const read = (name: string) => readFileSync(join(root, name), 'utf8')
    const write = (name: string, text: string) => {
        writeFileSync(join(root, name), text)
    }
    const json = (name: string) => JSON.parse(read(name)) as Manifest
    const plugins = readdirSync(join(root, 'plugins'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => `plugins/${entry.name}`)
        .toSorted()
    return { read, write, json, plugins }
}

export function found(root: string): Found[] {
    const { read, json, plugins } = files(root)
    const versions: Found[] = [
        ['@axle-rs/axle in package.json', json('package.json').devDependencies?.['@axle-rs/axle']],
        ['@axle-rs/plugin in pnpm-workspace.yaml', KIT.exec(read('pnpm-workspace.yaml'))?.[2]],
    ]
    for (const plugin of plugins) {
        versions.push([`${plugin}/package.json`, json(`${plugin}/package.json`).version])
        for (const match of read(`${plugin}/README.md`).matchAll(SOURCE)) {
            versions.push([`${plugin}/README.md`, match[2]])
        }
    }
    return versions
}

export function differences(root: string): Found[] {
    const versions = found(root)
    const axle = versions[0]?.[1]
    const wrong = versions.filter(([, version]) => version !== axle)
    if (!VERSION.test(axle ?? '') && versions[0]) wrong.unshift(versions[0])
    if (!files(root).read('CHANGELOG.md').split('\n').includes(`## ${axle}`)) {
        wrong.push(['CHANGELOG.md', `no ## ${axle} section`])
    }
    return wrong
}

export function set(root: string, version: string): void {
    const { read, write, json, plugins } = files(root)
    const change = (name: string, edit: (manifest: Manifest) => void) => {
        const manifest = json(name)
        edit(manifest)
        write(name, `${JSON.stringify(manifest, null, 4)}\n`)
    }
    change('package.json', (manifest) => {
        manifest.devDependencies = { ...manifest.devDependencies, '@axle-rs/axle': version }
    })
    write('pnpm-workspace.yaml', read('pnpm-workspace.yaml').replace(KIT, `$1${version}`))
    for (const plugin of plugins) {
        change(`${plugin}/package.json`, (manifest) => {
            manifest.version = version
        })
        write(
            `${plugin}/README.md`,
            read(`${plugin}/README.md`).replaceAll(SOURCE, `$1${version}$3`),
        )
    }
    const changelog = read('CHANGELOG.md')
    if (changelog.split('\n').includes(`## ${version}`)) return
    const section = `## ${version}\n\nReleased with [Axle ${version}](https://github.com/axle-rs/axle/releases/tag/v${version}).\n\n`
    const first = changelog.indexOf('\n## ')
    write(
        'CHANGELOG.md',
        first < 0
            ? `${changelog.trimEnd()}\n\n${section}`
            : changelog.slice(0, first + 1) + section + changelog.slice(first + 1),
    )
}

if (import.meta.main) {
    const root = join(import.meta.dirname, '..')
    const [command, version] = process.argv.slice(2)
    if (command === 'check') {
        const axle = found(root)[0]?.[1]
        const wrong = differences(root)
        if (wrong.length > 0) {
            console.error(
                `Every version must be Axle's exact version, ${axle}. Run node scripts/version.ts set <version>. These differ:`,
            )
            for (const [where, value] of wrong) console.error(`- ${where}: ${value}`)
            process.exit(1)
        }
        console.log(`Everything is at Axle's version, ${axle}.`)
    } else if (command === 'set' && VERSION.test(version ?? '')) {
        set(root, version ?? '')
        console.log(`Everything is now at Axle's version, ${version}.`)
    } else {
        console.error(
            'Usage: node scripts/version.ts check, or node scripts/version.ts set <version>, such as 1.0.0',
        )
        process.exit(1)
    }
}
