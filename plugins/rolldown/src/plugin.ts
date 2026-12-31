import { definePlugin } from '@axle-rs/plugin'
import {
    bundleOutputs,
    outputOption,
    PACKAGE_FILES,
    readConfig,
    readOption,
    taskName,
    toolTask,
} from '@axle-rs/plugin/javascript'

const outputs = (folder: string, config: string): string[] | undefined => {
    const dir = readOption(config, 'dir')
    if (dir !== outputOption(config, 'dir', { within: ['output'] })) return undefined
    return bundleOutputs(folder, dir === undefined ? 'dist' : dir, readOption(config, 'file'))
}

export default definePlugin({
    watch: ['**/rolldown.config.*', ...PACKAGE_FILES],
    tasks: (projects, { root, settings }) => {
        const build = taskName(settings, 'build', 'build')
        return projects.flatMap((project) => {
            const config = readConfig(root, project.folder, 'rolldown.config')
            if (config === undefined) return []
            return toolTask(root, project, {
                name: build,
                command: 'rolldown --config',
                scripts: ['rolldown -c'],
                outputs: outputs(project.folder, config),
            })
        })
    },
})
