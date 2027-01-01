<p align="center">
    <img src=".github/wordmark.svg" width="300" height="96" alt="Axle">
</p>

<h2 align="center">Axle plugins</h2>

<p align="center">Plugins for tools outside the official ones, released with every version of Axle.</p>

<p align="center">
    <a href="https://github.com/axle-rs/axle-plugins/actions/workflows/ci.yml"><img src="https://github.com/axle-rs/axle-plugins/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
    <a href="#license"><img src="https://img.shields.io/badge/license-MIT%20OR%20Apache--2.0-blue" alt="License"></a>
</p>

Plugins for [Axle](https://axlers.dev) that cover tools outside the [official plugins](https://axlers.dev/docs/plugins/), kept and released by the Axle team. Each is listed among the community plugins, so `axle add` installs it by name.

| Plugin                       | What it adds                                                                    | npm                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [Detox](plugins/detox)       | `build-e2e` and `e2e` tasks for apps with a Detox config, and `detox:setup`     | [`@axle-rs/plugin-detox`](https://www.npmjs.com/package/@axle-rs/plugin-detox)       |
| [Rolldown](plugins/rolldown) | a cached `build` task for packages with a Rolldown config, and `rolldown:setup` | [`@axle-rs/plugin-rolldown`](https://www.npmjs.com/package/@axle-rs/plugin-rolldown) |

```sh
axle add detox
```

## Running it locally

The plugins are TypeScript, written with [`@axle-rs/plugin`](https://www.npmjs.com/package/@axle-rs/plugin). This repository is a pnpm workspace that runs its own tasks with Axle.

The plugins are built and tested with the Axle in a checkout beside this one, never with a published version, so they always match its newest code. You need Node.js 26 or newer, pnpm and Rust; on Windows, Rust also needs the Visual Studio C++ Build Tools. Clone both and build Axle and the plugin kit:

```sh
git clone https://github.com/axle-rs/axle
git clone https://github.com/axle-rs/axle-plugins
cd axle
cargo build --release --package axle-cli
pnpm install
pnpm --filter @axle-rs/plugin build
```

Then, in this repository:

```sh
cd ../axle-plugins
pnpm install
pnpm build
pnpm test
pnpm check
```

| Command       | What it does                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm clean`  | deletes the installed packages, build output and caches, leaving only source code                  |
| `pnpm build`  | bundles each plugin and the kit into its `dist/plugin.js`, the file `axle-plugin.toml` runs        |
| `pnpm test`   | runs each plugin's tests and those of the scripts in `scripts`                                     |
| `pnpm check`  | checks the versions and formatting, lints with type information and type-checks; any warning fails |
| `pnpm format` | formats everything                                                                                 |

After pulling or changing Axle, build it and the kit again. Results cached with the old ones aren't used again.

Each plugin has two kinds of tests. `plugin.test.ts` answers Axle's questions in memory with sample repositories, through the kit's `start`. `axle.test.ts` runs the `axle` you built on a repository that lists the built plugin, with a stand-in for the tool, and checks the tasks run and come back from the cache as they should.

To try a plugin in a repository of your own, build it, then run there, with `axle` standing for the `target/release/axle` you built:

```sh
axle add <path to plugins/detox>
axle list
```

## Adding a plugin

1. Create it in `plugins/<name>`, following another plugin: `axle-plugin.toml`, `package.json` named `@axle-rs/plugin-<name>`, `src/plugin.ts`, `src/main.ts` and both kinds of tests, and its generators, if it has any, in `generators/`, each with a test that calls it. The guides to [writing a plugin](https://axlers.dev/docs/extending-axle/writing-a-plugin/) and [writing generators](https://axlers.dev/docs/crafting-your-repository/writing-generators/) explain each part.
2. Give it a README in the shape of the others, and add it to the table above.
3. Once it's published, add it to [the community plugins list](https://github.com/axle-rs/axle/blob/main/plugins/community/plugins.json) in Axle's repository, with its generators under `generators`.

## Releasing

Every plugin has the same version as Axle, and is released with each version of Axle. `pnpm check` fails when a plugin's version, the version in its README or the plugin kit's in `pnpm-workspace.yaml` differs from the checkout of Axle, or when `CHANGELOG.md` has no section for it.

When Axle releases a new version, check out its tag in `../axle` and build it again. Then move everything to it, commit and tag:

```sh
node scripts/version.ts set 1.0.0
pnpm install
pnpm check
pnpm test
git commit -am "chore: release 1.0.0"
git tag -a v1.0.0 -m v1.0.0
git push --follow-tags
```

`set` writes the version into each plugin's `package.json` and README and into `pnpm-workspace.yaml`, and adds a `CHANGELOG.md` section that points to Axle's release; add what changed in the plugins to it. Pushing the tag runs the release workflow, which builds Axle from the same tag, tests the plugins and runs `axle release publish`: it publishes each plugin to npm with provenance and creates the GitHub release, with the version's section of `CHANGELOG.md` as its notes. Its job runs in the `release` environment, whose `NPM_TOKEN` secret can publish the `@axle-rs` packages. The workflow can also be run by hand on a tag, to publish what an earlier run couldn't.

## Contributing

[Axle's contributing guide](https://github.com/axle-rs/axle/blob/main/CONTRIBUTING.md) applies here too. Please report security problems privately, as described in [SECURITY.md](SECURITY.md).

## License

The plugins are licensed under either of the [Apache License, Version 2.0](LICENSE-APACHE) or the [MIT License](LICENSE-MIT), at your option.
