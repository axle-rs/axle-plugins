import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { definePlugin, type TaskSettings } from '@axle-rs/plugin'
import { findConfig, PACKAGE_FILES, taskName, toolTask } from '@axle-rs/plugin/javascript'

const EXTENSIONS = ['js', 'cjs', 'json']

function inManifest(root: string, folder: string) {
    try {
        const manifest: unknown = JSON.parse(
            readFileSync(join(root, folder, 'package.json'), 'utf8'),
        )
        return typeof manifest === 'object' && manifest !== null && 'detox' in manifest
    } catch {
        return false
    }
}

const configured = (root: string, folder: string) =>
    findConfig(root, folder, '.detoxrc', EXTENSIONS) !== undefined ||
    findConfig(root, folder, 'detox.config', EXTENSIONS) !== undefined ||
    existsSync(join(root, folder, '.detoxrc')) ||
    inManifest(root, folder)

export default definePlugin({
    watch: ['**/.detoxrc', '**/.detoxrc.*', '**/detox.config.*', ...PACKAGE_FILES],
    tasks: (projects, { root, settings }) => {
        const build = taskName(settings, 'build', 'build-e2e')
        const test = taskName(settings, 'test', 'e2e')
        const cache = settings['cache'] ?? false
        if (typeof cache !== 'boolean') {
            throw new TypeError(
                `the setting cache has to be true or false, not ${JSON.stringify(cache)}`,
            )
        }
        const shared: TaskSettings = { cache, env: ['DETOX_*'] }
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
                          settings: {
                              ...shared,
                              outputs: ['artifacts/**'],
                              ...(build ? { dependsOn: [build] } : {}),
                          },
                      }),
                  ]
                : [],
        )
    },
})
