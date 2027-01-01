import { runInNewContext } from 'node:vm'

import { describe, expect, it } from 'vitest'

import { folder } from '../../../testing.ts'
import generate from '../generators/setup/generator.ts'

const input = (
    platform: 'ios' | 'android',
    dependencies: string[] = [],
    scheme = '',
): Parameters<typeof generate>[0] => ({
    variables: {
        app: '@acme/mobile',
        platform,
        scheme,
        simulator: 'iPhone 17',
        emulator: 'Pixel_9',
    },
    projects: [{ name: '@acme/mobile', path: 'apps/mobile', dependencies, type: 'module' }],
    root: '/repository',
    packageManager: 'pnpm',
    axleVersion: '1.0.0',
})

interface Config {
    apps: Record<string, { build: string; binaryPath: string }>
    devices: Record<string, { device: Record<string, string> }>
    configurations: Record<string, unknown>
}

const config = (files: ReturnType<typeof generate>, platform = 'linux') => {
    const script = files['.detoxrc.cjs']
    if (typeof script !== 'string') return JSON.parse(files['.detoxrc.json'] as string) as Config
    const module = { exports: {} }
    runInNewContext(script, { module, process: { platform } })
    return module.exports as Config
}

describe('detox:setup', () => {
    it('builds an iOS app from its scheme, named after the package by default', () => {
        const { apps, devices, configurations } = config(generate(input('ios')))
        expect(Object.keys(configurations)).toEqual(['ios.sim.debug'])
        expect(apps['ios.debug']?.build).toBe(
            'xcodebuild -workspace "ios/mobile.xcworkspace" -scheme "mobile" -configuration Debug -sdk iphonesimulator -derivedDataPath ios/build',
        )
        expect(apps['ios.debug']?.binaryPath).toBe(
            'ios/build/Build/Products/Debug-iphonesimulator/mobile.app',
        )
        expect(devices['simulator']?.device).toEqual({ type: 'iPhone 17' })
        expect(config(generate(input('ios', [], 'Acme App'))).apps['ios.debug']?.build).toContain(
            '-workspace "ios/Acme App.xcworkspace" -scheme "Acme App" ',
        )
    })

    it.each([
        ['{ "expo": { "name": "rn-app" } }', 'rnapp'],
        ['\uFEFF{ "expo": { "name": "Café 2" } }', 'Cafe2'],
        ['{ "expo": { "name": "--" } }', 'app'],
        ['{ "expo": {} }', 'acmemymobile'],
        ['not JSON', 'acmemymobile'],
    ])('names an Expo app the way prebuild does: %s', (json, scheme) => {
        const given = input('ios', ['expo'])
        const expo = {
            ...given,
            variables: { ...given.variables, app: '@acme/my-mobile' },
            projects: given.projects.map((project) => ({ ...project, name: '@acme/my-mobile' })),
            root: folder({ 'apps/mobile/app.json': json }),
        }
        const app = config(generate(expo)).apps['ios.debug']
        expect(app?.build).toContain(`-workspace "ios/${scheme}.xcworkspace" -scheme "${scheme}" `)
        expect(app?.binaryPath).toContain(`/${scheme}.app`)
        const own = { ...expo, variables: { ...expo.variables, scheme: 'my-app' } }
        expect(config(generate(own)).apps['ios.debug']?.build).toContain('-scheme "my-app" ')
    })

    it.each(['Smørrebrød', 'Straße', 'Łódź', 'Приложение'])(
        'asks for the scheme of an Expo app whose name prebuild spells its own way: %s',
        (name) => {
            const root = folder({ 'apps/mobile/app.json': JSON.stringify({ expo: { name } }) })
            expect(() => generate({ ...input('ios', ['expo']), root })).toThrow(
                `expo prebuild spells the name ${name} with other letters in ios; give scheme`,
            )
            const given = { ...input('ios', ['expo'], 'Own'), root }
            expect(config(generate(given)).apps['ios.debug']?.build).toContain('-scheme "Own" ')
            expect(() => generate({ ...input('android', ['expo']), root })).not.toThrow()
        },
    )

    it('builds an Android app on the emulator it names', () => {
        const { apps, devices, configurations } = config(generate(input('android')))
        expect(Object.keys(configurations)).toEqual(['android.emu.debug'])
        expect(apps['android.debug']?.build).toBe(
            'cd android && ./gradlew assembleDebug assembleAndroidTest -DtestBuildType=debug',
        )
        expect(devices['emulator']?.device).toEqual({ avdName: 'Pixel_9' })
    })

    it('runs the Gradle wrapper that the system has', () => {
        const files = generate(input('android'))
        expect(files).not.toHaveProperty(['.detoxrc.json'])
        const build = (platform: string) => config(files, platform).apps['android.debug']?.build
        const rest = 'assembleDebug assembleAndroidTest -DtestBuildType=debug'
        expect(build('win32')).toBe(`cd android && gradlew.bat ${rest}`)
        expect(build('darwin')).toBe(`cd android && ./gradlew ${rest}`)
    })

    it('makes the native project first for an Expo app', () => {
        expect(config(generate(input('ios', ['expo']))).apps['ios.debug']?.build).toMatch(
            /^expo prebuild --platform ios && xcodebuild /,
        )
        expect(config(generate(input('android', ['expo']))).apps['android.debug']?.build).toMatch(
            /^expo prebuild --platform android && cd android/,
        )
    })

    it('adds a first test, the scripts and what they need', () => {
        const files = generate(input('ios'))
        expect(Object.keys(files).toSorted()).toEqual([
            '.detoxrc.json',
            '.gitignore',
            'e2e/app.e2e.cjs',
            'e2e/jest.config.cjs',
            'package.json',
        ])
        expect(files['e2e/jest.config.cjs']).toContain("testMatch: ['<rootDir>/e2e/**/*.e2e.cjs']")
        expect(files['package.json']).toEqual({
            json: {
                scripts: { 'build-e2e': 'detox build', e2e: 'detox test' },
                devDependencies: { '@jest/globals': '^30.5.2', detox: '^20.51.4', jest: '^30.5.2' },
            },
        })
    })
})
