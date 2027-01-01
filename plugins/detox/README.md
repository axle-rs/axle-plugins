# @axle-rs/plugin-detox

An [Axle](https://axlers.dev) plugin that gives every app with a [Detox](https://wix.github.io/Detox/) config tasks to build it for end-to-end tests and run them.

## Add it

```sh
axle add detox
```

This writes it into the root `axle.toml`:

```toml
[plugins.detox]
source = "npm:@axle-rs/plugin-detox@1.0.0"
hash = "sha256-…"
```

## Tasks

An app with a `.detoxrc`, a `.detoxrc.js`, `.cjs` or `.json`, or a `detox.config.js`, `.cjs` or `.json` in its folder, or a `detox` key in its `package.json`, gets:

| Task        | Command       | Settings                                                                      |
| ----------- | ------------- | ----------------------------------------------------------------------------- |
| `build-e2e` | `detox build` | not cached, `env` `DETOX_*`                                                   |
| `e2e`       | `detox test`  | not cached, `env` `DETOX_*`, `outputs` `artifacts/**`, depends on `build-e2e` |

Each command runs through the repository's package manager, such as `yarn detox test`, so it uses the version the app installs.

End-to-end tests drive a simulator or a device, whose state Axle can't see, so neither task is cached unless the `cache` setting says so. Both see the `DETOX_*` environment variables, such as `DETOX_CONFIGURATION`, and a change to one of them is a change to the task. `e2e` keeps the `artifacts` folder Detox writes screenshots, logs and videos to.

## Scripts the repository already has

An app's own script wins. When its `package.json` has a `build-e2e` or `e2e` script that runs something else, the plugin leaves that task alone and Axle runs the script. A script that only runs the same command is replaced by the plugin's task, which runs the same command and adds its settings. The repository's `axle.toml` changes a task as it would any other, and wins over the plugin.

## Generator

`detox:setup` sets Detox up in a React Native or Expo app, in the [Generate form](https://axlers.dev/docs/getting-started/editor-integration/) or with [`axle generate`](https://axlers.dev/docs/reference/generate/):

```sh
axle generate detox:setup --set app=mobile --set platform=ios
```

`platform` is `android`, the default, or `ios`, which builds only on macOS. It writes a `.detoxrc.json`, or for Android a `.detoxrc.cjs` that picks the Gradle wrapper for Windows or the other systems, with one configuration for `platform`, so `detox build` and `detox test` need no `-c`, a Jest config and a first test in `e2e`, named `app.e2e.cjs` so the app's own Jest tests don't pick it up, ignores `artifacts/`, and adds the `build-e2e` and `e2e` scripts, Detox and Jest to the app's `package.json`, keeping what's there. It stops without writing anything when the app already has a Detox config. With pnpm, Axle allows and runs Detox's build script when it installs, since Detox needs it. Like every generator in TypeScript, it needs Node.js 22.18 or later.

| Platform  | Configuration       | Built with                                                                               | Runs on                                            |
| --------- | ------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `ios`     | `ios.sim.debug`     | `xcodebuild` from `ios/<scheme>.xcworkspace`, the app's name unless you give `scheme`    | the simulator, `iPhone 17` unless you give another |
| `android` | `android.emu.debug` | `./gradlew assembleDebug assembleAndroidTest`, or `gradlew.bat` on Windows, in `android` | the Android emulator you name                      |

For an Expo app, the build starts with `expo prebuild`, which makes the `ios` or `android` folder. Prebuild names the iOS project after `expo.name` in `app.json`, or after the whole package name when there is none, keeping only its letters and digits, without accents, so the default scheme does too: `rn-app` gives `rnapp`, and a package `@acme/mobile` without `expo.name` gives `acmemobile`. Prebuild spells other letters, such as ø, ß or Cyrillic ones, its own way, so for a name with them the generator stops and asks for `scheme`, the name of the `.xcworkspace` prebuild writes in `ios`. Debug builds load the app's JavaScript from Metro, so start it before the tests, with the app's `dev` or `start` script, or with `axle run dev` when the repository uses the [React Native plugin](https://axlers.dev/docs/official-plugins/react-native/). On Android, Detox also needs its test code in the `android` folder, which the generator can't write: follow Detox's [Android setup](https://wix.github.io/Detox/docs/introduction/project-setup).

## Settings

| Setting | Default       | Meaning                                                |
| ------- | ------------- | ------------------------------------------------------ |
| `build` | `"build-e2e"` | the name of the build task, or `false` to leave it out |
| `test`  | `"e2e"`       | the name of the test task, or `false` to leave it out  |
| `cache` | `false`       | whether both tasks are cached                          |

```toml
[plugins.detox]
source = "npm:@axle-rs/plugin-detox@1.0.0"
hash = "sha256-…"
test = "test-e2e"
cache = true
```

Without a build task, `e2e` depends on nothing, for apps that are built some other way.

The plugin's answers are kept until a Detox config, a `package.json`, `pnpm-workspace.yaml` or a lockfile changes.

## License

Licensed under either of the [Apache License, Version 2.0](https://github.com/axle-rs/axle-plugins/blob/main/LICENSE-APACHE) or the [MIT license](https://github.com/axle-rs/axle-plugins/blob/main/LICENSE-MIT), at your option.
