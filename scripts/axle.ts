import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export const CHECKOUT = join(import.meta.dirname, '../../axle')

const program = process.platform === 'win32' ? 'axle.exe' : 'axle'

export const binary = (checkout = CHECKOUT) => join(checkout, 'target/release', program)

export function missing(checkout = CHECKOUT): string | undefined {
    if (!existsSync(join(checkout, 'Cargo.toml'))) {
        return `there is no checkout of Axle at ${checkout}; clone https://github.com/axle-rs/axle there`
    }
    if (!existsSync(binary(checkout))) {
        return `Axle isn't built; run cargo build --release --package axle-cli in ${checkout}`
    }
    if (!existsSync(join(checkout, 'npm/plugin/dist/index.js'))) {
        return `the plugin kit isn't built; run pnpm install and pnpm --filter @axle-rs/plugin build in ${checkout}`
    }
    return undefined
}

export function fingerprint(checkout = CHECKOUT): string {
    const kit = join(checkout, 'npm/plugin/dist')
    const files = readdirSync(kit, { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.js') || file.endsWith('.ts'))
        .toSorted()
        .map((file) => join(kit, file))
    const hash = createHash('sha256')
    for (const file of [binary(checkout), ...files]) hash.update(readFileSync(file))
    return hash.digest('hex')
}

if (import.meta.main) {
    const problem = missing()
    if (problem !== undefined) {
        console.error(`axle: ${problem}`)
        process.exit(1)
    }
    const { status } = spawnSync(binary(), process.argv.slice(2), {
        stdio: 'inherit',
        env: { ...process.env, CHECKOUT: fingerprint() },
    })
    process.exit(status ?? 1)
}
