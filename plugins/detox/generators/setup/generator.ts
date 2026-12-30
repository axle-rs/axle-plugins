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

function ios(scheme: string, simulator: string, prebuild: string) {
    return {
        apps: {
            'ios.debug': {
                type: 'ios.app',
                binaryPath: `ios/build/Build/Products/Debug-iphonesimulator/${scheme}.app`,
                build: `${prebuild}xcodebuild -workspace ios/${scheme}.xcworkspace -scheme ${scheme} -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build`,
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
}: GeneratorInput<Variables>): GeneratedFiles {
    const { app, platform } = variables
    const expo = projects.find((each) => each.name === app)?.dependencies.includes('expo') ?? false
    const prebuild = expo ? `expo prebuild --platform ${platform} && ` : ''
    const target =
        platform === 'ios'
            ? ios(variables.scheme || unscoped(app), variables.simulator, prebuild)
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
