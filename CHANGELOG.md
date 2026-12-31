# Changelog

Every plugin here has the same version as [Axle](https://github.com/axle-rs/axle) and is released with it, newest first.

## 1.1.0

Released with [Axle 1.1.0](https://github.com/axle-rs/axle/releases/tag/v1.1.0).

- **Detox:** `detox:setup` tests on Android unless you choose iOS, since iOS builds only on macOS.
- **Detox:** `detox:setup` names its first test `e2e/app.e2e.cjs`, so the app's own Jest tests no longer pick it up and fail.
- **Detox:** `detox:setup` for Android writes a `.detoxrc.cjs` that runs `gradlew.bat` on Windows and `./gradlew` elsewhere, so the build works on every system.
- **Detox:** `detox:setup` names the Xcode workspace and scheme of an Expo app the way `expo prebuild` does, so `rn-app` gives `rnapp`, asks for `scheme` when the name has letters such as ø or ß that prebuild spells its own way, and quotes a scheme with spaces.
- **Rolldown:** `rolldown:setup` says that a `build` script the package already had is kept, so it's clear Rolldown doesn't build yet.
- **Rolldown:** `rolldown:setup` stops at `tsdown.config.cts` and `tsdown.config.cjs` too, and installs Rolldown 1.6.0.
- **Rolldown:** `rolldown:setup` works in a package whose `package.json` starts with a byte order mark.
- **Rolldown:** `rolldown:setup` with `format=cjs` writes `.cjs` files in a package with `"type": "module"`, so Node reads them as CommonJS.
- **Rolldown:** a build that writes to one file, or whose config has a plugin with a `dir` or `file` option, leaves its outputs for Axle to find, so source maps and other files come back from the cache too. So does a config that writes `dir` or `file` in shorthand, or takes options from elsewhere, as with `...shared`.
- **Settings:** both plugins list their settings in `axle-plugin.toml`, so Axle 1.1 warns about a misspelled one.
- **npm packages:** both plugins are published with provenance.

## 1.0.0

Released with [Axle 1.0.0](https://github.com/axle-rs/axle/releases/tag/v1.0.0).

- **Rolldown:** `rolldown:setup` builds from the package's own entry when it has no `src/index.ts`, such as `app.js` in an Express app, found from its `main` field or its first index or app file.

## 0.2.0

Released with Axle 0.2.0.

- **Detox:** `detox:setup` sets Detox up in a React Native or Expo app for iOS or Android: a `.detoxrc.json` with one configuration, a Jest config, a first test, the `build-e2e` and `e2e` scripts and what they need. For an Expo app, the build runs `expo prebuild` first.
- **Rolldown:** `rolldown:setup` sets Rolldown up in a package: a `rolldown.config.ts`, a `build` script and Rolldown.
- **Generators:** both plugins need Node.js 22.18 or later, for their generators in TypeScript.

## 0.1.1

The first version, with the [Detox](plugins/detox) and [Rolldown](plugins/rolldown) plugins.
