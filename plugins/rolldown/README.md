# @axle-rs/plugin-rolldown

An [Axle](https://axlers.dev) plugin that gives every package with a [Rolldown](https://rolldown.rs) config a `build` task, with the bundle cached.

## Add it

```sh
axle add rolldown
```

This writes it into the root `axle.toml`:

```toml
[plugins.rolldown]
source = "npm:@axle-rs/plugin-rolldown@1.0.0"
hash = "sha256-…"
```

## Tasks

A package or project with a `rolldown.config.ts`, `.mts`, `.cts`, `.js`, `.mjs` or `.cjs` in its folder gets:

| Task    | Command             | Settings                    |
| ------- | ------------------- | --------------------------- |
| `build` | `rolldown --config` | `outputs` the output folder |

The command runs through the repository's package manager, such as `pnpm exec rolldown --config`, so it uses the version the package installs.

The outputs are read from the config without running it: `output.dir`, or `dist` for a config that sets neither `dir` nor `file`. When the config sets `file`, since source maps and other files can land beside it, sets `dir` to something other than a plain string or to different values in different outputs, takes options from elsewhere, as with `...shared`, or a plugin in it has a `dir` or `file` option of its own, the plugin leaves `outputs` out and Axle [finds the outputs](https://axlers.dev/docs/reference/cache/#outputs) the build writes itself.

## Scripts the repository already has

A package's own script wins. When its `package.json` has a `build` script that runs something else, the plugin leaves the task alone and Axle runs the script. A script that only runs the same command, `rolldown --config` or `rolldown -c`, is replaced by the plugin's task, which runs the same command and adds its settings. The repository's `axle.toml` changes a task as it would any other, and wins over the plugin.

## Generator

`rolldown:setup` sets Rolldown up in a package, in the [Generate form](https://axlers.dev/docs/getting-started/editor-integration/) or with [`axle generate`](https://axlers.dev/docs/reference/generate/):

```sh
axle generate rolldown:setup --set package=@acme/utils
```

It writes a `rolldown.config.ts` that bundles `input`, `src/index.ts` unless you give another, into `dist` as `format`, `esm` or `cjs`, which it writes as `.cjs` files in a package with `"type": "module"`, so point `main` or `exports` at `dist/index.cjs` there. It ignores `dist/`, and adds a `build` script and Rolldown to the package's `package.json`, keeping what's there. A package that already has a `build` script, such as `tsc`, keeps it, and the generator says so; change it to `rolldown -c` to build with Rolldown. It stops without writing anything when the package already has a Rolldown or tsdown config. Like every generator in TypeScript, it needs Node.js 22.18 or later.

## Settings

| Setting | Default   | Meaning                                                |
| ------- | --------- | ------------------------------------------------------ |
| `build` | `"build"` | the name of the build task, or `false` to leave it out |

```toml
[plugins.rolldown]
source = "npm:@axle-rs/plugin-rolldown@1.0.0"
hash = "sha256-…"
build = "bundle"
```

The plugin's answers are kept until a `rolldown.config.*`, a `package.json`, `pnpm-workspace.yaml` or a lockfile changes.

## License

Licensed under either of the [Apache License, Version 2.0](https://github.com/axle-rs/axle-plugins/blob/main/LICENSE-APACHE) or the [MIT license](https://github.com/axle-rs/axle-plugins/blob/main/LICENSE-MIT), at your option.
