import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { definePlugin } from '@axle-rs/plugin'
import {
    findConfig,
    outputGlob,
    PACKAGE_FILES,
    readOption,
    taskName,
    toolTask,
} from '@axle-rs/plugin/javascript'

const OUTPUT_DIR = /(?<![\w$.])output\s*:\s*\{[^{}]*?(?<![\w$.])dir\s*:/g
const ANY_DIR = /(?<![\w$.])dir\s*:/g

const count = (config: string, pattern: RegExp) => [...config.matchAll(pattern)].length

const outputs = (folder: string, config: string): string[] | undefined => {
    const dir = readOption(config, 'dir')
    if (dir === null || readOption(config, 'file') !== undefined) return undefined
    if (count(config, ANY_DIR) !== count(config, OUTPUT_DIR)) return undefined
    const output = outputGlob(folder, dir ?? 'dist')
    return output ? [output] : undefined
}

export default definePlugin({
    watch: ['**/rolldown.config.*', ...PACKAGE_FILES],
    tasks: (projects, { root, settings }) => {
        const build = taskName(settings, 'build', 'build')
        return projects.flatMap((project) => {
            const file = findConfig(root, project.folder, 'rolldown.config')
            if (!file) return []
            const found = outputs(
                project.folder,
                readFileSync(join(root, project.folder, file), 'utf8'),
            )
            return toolTask(root, project, {
                name: build,
                command: 'rolldown --config',
                scripts: ['rolldown -c'],
                ...(found ? { settings: { outputs: found } } : {}),
            })
        })
    },
})
