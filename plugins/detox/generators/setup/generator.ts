import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import type { GeneratedFiles, GeneratorInput } from '@axle-rs/plugin/generators'

type Platform = 'ios' | 'android'

interface Variables {
    app: string
    platform: Platform
    scheme: string
    simulator: string
    emulator: string
}

const unscoped = (name: string) => name.slice(name.lastIndexOf('/') + 1)

const expoName = (folder: string): string | undefined => {
    try {
        const text = readFileSync(join(folder, 'app.json'), 'utf8').replace(/^\uFEFF/, '')
        const { expo } = JSON.parse(text) as { expo?: { name?: unknown } }
        return typeof expo?.name === 'string' ? expo.name : undefined
    } catch {
        return undefined
    }
}

const sanitized = (name: string) => {
    const kept = name
        .replaceAll(/[^\p{L}\p{N}]/gu, '')
        .normalize('NFKD')
        .replaceAll(/\p{M}/gu, '')
    if (/[^A-Za-z0-9]/u.test(kept)) {
        throw new Error(
            `expo prebuild spells the name ${name} with other letters in ios; give scheme the name of the workspace it writes there`,
        )
    }
    return kept || 'app'
}

function ios(scheme: string, simulator: string, prebuild: string) {
    return {
        apps: {
            'ios.debug': {
                type: 'ios.app',
                binaryPath: `ios/build/Build/Products/Debug-iphonesimulator/${scheme}.app`,
                build: `${prebuild}xcodebuild -workspace "ios/${scheme}.xcworkspace" -scheme "${scheme}" -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build`,
            },
        },
        devices: { simulator: { type: 'ios.simulator', device: { type: simulator } } },
        configurations: { 'ios.sim.debug': { device: 'simulator', app: 'ios.debug' } },
    }
}

function android(emulator: string, prebuild: string) {
    return {
        apps: {
            'android.debug': {
                type: 'android.apk',
                binaryPath: 'android/app/build/outputs/apk/debug/app-debug.apk',
                build: `${prebuild}cd android && \${gradlew} assembleDebug assembleAndroidTest -DtestBuildType=debug`,
                reversePorts: [8081],
            },
        },
        devices: { emulator: { type: 'android.emulator', device: { avdName: emulator } } },
        configurations: { 'android.emu.debug': { device: 'emulator', app: 'android.debug' } },
    }
}

const forAndroid = (config: string) =>
    `const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew'

module.exports = ${config.replace(/"build": "(.*)"/u, (_, command: string) => `"build": \`${command}\``)}
`

export default function generate({
    variables,
    projects,
    root,
}: GeneratorInput<Variables>): GeneratedFiles {
    const { app, platform } = variables
    const project = projects.find((each) => each.name === app)
    const expo = project?.dependencies.includes('expo') ?? false
    const scheme = () =>
        expo
            ? sanitized(expoName(join(root, project?.path ?? '.')) ?? unscoped(app))
            : unscoped(app)
    const prebuild = expo ? `expo prebuild --platform ${platform} && ` : ''
    const target =
        platform === 'ios'
            ? ios(variables.scheme || scheme(), variables.simulator, prebuild)
            : android(variables.emulator, prebuild)
    const config = {
        testRunner: {
            args: { $0: 'jest', config: 'e2e/jest.config.cjs' },
            jest: { setupTimeout: 120000 },
        },
        ...target,
    }
    const written = JSON.stringify(config, null, 4)
    return {
        ...(platform === 'android'
            ? { '.detoxrc.cjs': forAndroid(written) }
            : { '.detoxrc.json': `${written}\n` }),
        'e2e/jest.config.cjs': `module.exports = {
    rootDir: '..',
    testMatch: ['<rootDir>/e2e/**/*.e2e.cjs'],
    testTimeout: 120000,
    maxWorkers: 1,
    globalSetup: 'detox/runners/jest/globalSetup',
    globalTeardown: 'detox/runners/jest/globalTeardown',
    reporters: ['detox/runners/jest/reporter'],
    testEnvironment: 'detox/runners/jest/testEnvironment',
    verbose: true,
}
`,
        'e2e/app.e2e.cjs': `const { describe, it } = require('@jest/globals')
const { device } = require('detox')

describe('the app', () => {
    it('opens', async () => {
        await device.launchApp({ newInstance: true })
    })
})
`,
        '.gitignore': 'artifacts/\n',
        'package.json': {
            json: {
                scripts: { 'build-e2e': 'detox build', e2e: 'detox test' },
                devDependencies: {
                    '@jest/globals': '^30.5.2',
                    detox: '^20.51.4',
                    jest: '^30.5.2',
                },
            },
        },
    }
}
