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

const outputs = (folder: string, config: string): string[] | undefined => {
    const dir = readOption(config, 'dir')
    const file = readOption(config, 'file')
    if (dir === null || file === null) return undefined
    if (dir === undefined && file === undefined) {
        const output = outputGlob(folder, 'dist')
        return output ? [output] : undefined
    }
    const found = [
        dir === undefined ? undefined : outputGlob(folder, dir),
        file === undefined ? undefined : outputGlob(folder, file)?.replace(/\/\*\*$/, ''),
    ].filter((output) => output !== undefined)
    return found.length > 0 ? found : undefined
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
