import { existsSync } from 'node:fs'
import { join } from 'node:path'

import { definePlugin, type TaskSettings } from '@axle-rs/plugin'
import {
    after,
    findConfig,
    flagSetting,
    PACKAGE_FILES,
    packageJson,
    taskName,
    toolTask,
} from '@axle-rs/plugin/javascript'

const EXTENSIONS = ['js', 'cjs', 'json']

const configured = (root: string, folder: string) =>
    findConfig(root, folder, '.detoxrc', EXTENSIONS) !== undefined ||
    findConfig(root, folder, 'detox.config', EXTENSIONS) !== undefined ||
    existsSync(join(root, folder, '.detoxrc')) ||
    packageJson(root, folder)?.['detox'] !== undefined

export default definePlugin({
    watch: ['**/.detoxrc', '**/.detoxrc.*', '**/detox.config.*', ...PACKAGE_FILES],
    tasks: (projects, { root, settings }) => {
        const build = taskName(settings, 'build', 'build-e2e')
        const test = taskName(settings, 'test', 'e2e')
        const shared: TaskSettings = {
            cache: flagSetting(settings, 'cache', false),
            env: ['DETOX_*'],
        }
        return projects.flatMap((project) =>
            configured(root, project.folder)
                ? [
                      ...toolTask(root, project, {
                          name: build,
                          command: 'detox build',
                          settings: shared,
                      }),
                      ...toolTask(root, project, {
                          name: test,
                          command: 'detox test',
                          settings: after({ ...shared, outputs: ['artifacts/**'] }, build),
                      }),
                  ]
                : [],
        )
    },
})
