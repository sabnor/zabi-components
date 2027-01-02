# Releasing

This project does not use GitHub Actions. Every gate runs on your machine, and
publishing is a manual `npm publish`. The steps below are the ones the old
`publish.yml` workflow ran, in the same order.

## 1. Gates

Run all of these from a clean tree on the branch you intend to release.

```sh
npm run check        # svelte-check, import/layout checks, design checks
npm test             # unit tests (vitest)
npm run test:themes  # theme output: determinism + frozen hashes
npm run test:codemod # the codemod, built into dist and run from there
npm run test:mcp     # the MCP server, built into dist and spoken to over stdin
npm run test:e2e     # Playwright, full suite
npm run build:lib    # builds dist and runs verify-build.js on it
npm run test:compat  # the packed tarball in a SvelteKit 2 app (see "The SvelteKit 2 gate")
```

`npm pack --dry-run` is a useful last look at what will actually ship.

**Node 22.17 or newer.** The gates run on SvelteKit 3 (with Vite 8 and TypeScript 6), which needs it; `node -v`
before anything else. `package.json` has no `engines` field on purpose: the file is published, and an app that
installs the package on SvelteKit 2 needs no such Node. The package's peer
range also allows SvelteKit 2: `npm run test:compat` is the one gate that runs on it, and "The SvelteKit 2 gate"
below says what it checks there and what it does not. SvelteKit 3 stops with an
error when a `svelte.config.js` exists; its options are in `kit-options.js`. `package-lock.json` is written with
npm 11: npm 10.9 installs from it with `npm ci`, but fails on a dependency change ("Cannot read properties of null
(reading 'edgesOut')"), so use `npx npm@11 install` for those.

`build:lib` also writes the documentation for coding agents to `dist/docs`
(`scripts/build-agent-docs.js`): one Markdown file per component, `AGENTS.md`,
`index.md`, the guides and `catalog.json`. In the `npm pack --dry-run` list,
look for `dist/docs/AGENTS.md`, `dist/docs/guides/form-validation.md` and one
file per component.

`build:lib` copies the MCP server from `mcp/` to `dist/mcp` as well
(`scripts/build-mcp.js`): four files, with `dist/mcp/cli.js` as the bin
`zabi-mcp`. `verify-build.js` starts it from `dist` and asks it for one
component.

The Playwright suite includes the accessibility scan (`playwright/axe.spec.ts`), which compares what axe-core finds
on every component page with `src/lib/accessibility/axe-results.json`. When it fails after a change that was meant
to change the result, record again and commit the file; the `/accessibility` page of the site is made from it.

```sh
AXE_RECORD=1 npx playwright test playwright/axe.spec.ts   # write the results file
npm run sync:keyboard-coverage                             # after adding or renaming a test file
PLAYWRIGHT_WEBKIT=1 npm run test:e2e                       # also run in WebKit (needs `npx playwright install webkit`)
PLAYWRIGHT_FIREFOX=1 npm run test:e2e                      # also run in Firefox (needs `npx playwright install firefox`)
# In both, the tests that use CDP fail with "only available in Chromium".
```

The package lists no install scripts. `prepare` used to patch `@lucide/svelte`'s
typings in `node_modules`, and npm named it in an `install-scripts` notice for
anyone installing a tarball; it is now `npm run fix:lucide-types`, which nobody
has to run for the gates (see docs/lucide-icons.md). One consequence: `npm pack`
now runs no script at all, so it packs whatever `dist/` holds; run
`npm run build:lib` first. `npm publish` still builds through `prepublishOnly`,
which also runs the gates above that need no browser (§ 3).

### The SvelteKit 2 gate

`npm run test:compat` builds the package, packs it, and installs the tarball in a SvelteKit 2 app
(`compat/sveltekit-2`), once for each profile of `compat/profiles.json`:

- `floor`: the lowest versions the package allows, pinned exactly in `compat/sveltekit-2/package.json`
  (SvelteKit 2.0.0, Svelte 5.43.8, and the Vite, vite-plugin-svelte, Tailwind, `@lucide/svelte` and MapLibre that
  go with them).
- `kit2-latest`: the newest SvelteKit 2 and the newest Svelte 5, with the tools they take.

There is no SvelteKit 3 profile: the gates above run on SvelteKit 3.

For each profile it runs these steps, and stops at the first that fails:

1. **install**, from the registry, without a lockfile. It then checks that the direct dependencies are the
   versions asked for, that there is one copy of `svelte`, `@sveltejs/kit` and `@lucide/svelte`, and that
   `zabi-components` is the tarball (no link, no `src`).
2. **pages**: `compat/generate-pages.js` copies the docs site's live examples into the app and rewrites every
   import of a component into an import of `zabi-components`. An example that imports something the package does
   not export stops the run. So does an exported component that no page draws, unless `compat/coverage.json`
   names a page written by hand for it, or lists it under `none`, with a reason.
3. **check**: `svelte-check` on the app, with no error.
4. **build**: `vite build` with `adapter-node`, prerendering every component page.
5. **browser**: the built app, served by Node, in Chromium (the Playwright of this repository, with its own
   config, on `PLAYWRIGHT_PORT` or 5199, and the port after it for step 6). Every page is opened: the server's
   markup has the examples, the page hydrates, and a console error, a hydration warning, an uncaught exception or
   a failed request fails it (`compat/sveltekit-2/tests/support.ts` lists the exceptions, each with its reason).
   Then what depends on SvelteKit: Pagination with `href` (navigation, cancelled and refused navigation, focus),
   an overlay that is open when the app navigates (scroll lock released, focus in the document), the fields in a
   form with a form action (native, `use:enhance` through `Form`, and a plain `<form use:enhance>`),
   `focusFirstInvalid` after an action that fails for two fields (with `error` as a list and `required="mark"`),
   CommandPalette opened by its button and by its shortcut, narrowed by typing and a command run, components
   that draw a link navigating through the router, AppNavigation with the address from SvelteKit, and some pages
   with JavaScript off.
6. **dev**: `vite dev`, the pages that use SvelteKit opened once. Every warning the server writes and every
   warning or error in the browser console has to be one the profile expects (`devOutput` in
   `compat/profiles.json`, each with its reason); anything else fails. The summary prints them.

It ends with one block per profile (versions installed, time per step, coverage, dev messages) and the wall time
of each. Exit code 0 means every profile passed. On a pass it removes `compat/.work`; on a failure it leaves the
app and the logs there (`compat/.work/logs/<profile>/`), and `--keep` leaves them after a pass too. The other
flags are at the top of `compat/run.js`.

**The server it presses is its own.** Each server is started on `PLAYWRIGHT_PORT` (5199 when not set; the dev
server on the next port). If something answers there before the server is started, the run stops and says so: it
does not press an app left over from another run. Once its server answers, the run reads the app's first page,
which says the version of the package and the profile it was installed with, and stops if that is not this run's.
`--skip-lib-build` packs the `dist` that is there and the summary says so; it is refused with `--update-locks`,
since a record is of the package as it is. `tests/compat-runner.test.ts` checks these parts in the main suite.

**Why it is not in `prepublishOnly`.** It needs a browser and the registry, and `prepublishOnly` holds the gates
that need neither. It also installs whatever the registry resolves that minute, so it can fail on a release of
somebody else's package; that should stop a release when you have read why, not in the middle of `npm publish`.
Both profiles together take five to seven minutes on the machine this was written on. Run it before step 3, from the
commit you publish.

**Versions: pinned, resolved again every run, and recorded.** The app's direct dependencies are exact versions
(`floor`) or ranges (`kit2-latest`). Nothing below them is locked: each run resolves again, as `npm install` in a
new app does, because that is where a consumer meets a new release of a transitive dependency (a new `esrap`
under an old `svelte`, for one). `compat/locks/<profile>.json` records what the last accepted run resolved. A
run prints every package that now resolves to another version, so a failure that comes from outside can be told
from one that comes from the package. `--locked` installs exactly what the record says; `--update-locks` writes
the record again after a pass. Commit the records when they change.

**What a pass shows.** On SvelteKit 2, with the published files and nothing else of this repository: every
exported component compiles, renders on the server and hydrates without an error in the docs examples, the
package's types pass `svelte-check` in a consumer, and the SvelteKit behaviour in step 5 works.

**What it does not show.** The Playwright suite and the axe scan run on SvelteKit 3 only: keyboard handling,
layout at each width, themes, contrast and accessibility rules are not checked on SvelteKit 2. The gate runs in
Chromium, on Node 22, with npm. It opens each example and presses a control or two; it does not walk through
every prop. Versions between the two profiles are not installed. The `floor` profile uses SvelteKit 2.0.0, which
has published advisories: the app is private and exists for this test.

**Adding a profile.** Add an entry to `profiles` in `compat/profiles.json` with a `description` and a `set` of
`name: version` for the dependencies of `compat/sveltekit-2/package.json` that differ from the floor. Run
`npm run test:compat -- --profile <name>`, add a `devOutput` entry with a reason for each dev message that is not
the package's, then `--update-locks` and commit. `--set name=version` tries a version without editing a file.

**Moving the floor.** The floor is the lowest version in each peer range of the root `package.json`. When a peer
range changes, change the pins in `compat/sveltekit-2/package.json` to the new lowest versions (exact, no `^`),
take the lowest versions of the tools that those accept, run `--profile floor --update-locks`, and remove the
`devOutput` entries the summary says matched nothing. The app is written for SvelteKit 2.0 (`$app/stores`, no
`$app/state`); it can use newer APIs once the floor has them.

**When the docs examples change.** Nothing to do: the pages are made from them on every run. A new exported
component needs a live example on the docs site or a page under `compat/sveltekit-2/src/routes/extra` with an
entry in `compat/coverage.json`; `tests/compat-coverage.test.ts` fails in `npm test` until it has one.

### If a theme test fails on the frozen hashes

The `test:themes` snapshot pins the built CSS. When a token change is
intentional, refresh it — the determinism half of that test must still pass, or
the build is not reproducible and the snapshot is hiding a real problem.

```sh
UPDATE_SNAPSHOTS=1 npm run test:themes
```

### If Playwright hangs with no output

A version too old for the local Node deadlocks in its TypeScript loader,
printing only a DEP0205 `module.register()` warning. Confirm with
`npx playwright test --list`, which does discovery only: if that hangs too, it is
the loader, not your tests. Upgrade `@playwright/test`.

A killed run can leave Vite holding the port, and the next run then fails with
"is already used":

```sh
lsof -nP -tiTCP:5180 -sTCP:LISTEN | xargs kill -9
```

### If a Playwright test fails only now and then

Two runs on one machine need a port each: `PLAYWRIGHT_PORT=5199 npm run test:e2e`.
Stop a run by its own port or process id, never by name, or you stop the
other one too.

The suite is timed for a machine that is otherwise idle. With other runs or
dev servers busy beside it, tests time out in places that have nothing wrong
with them (a click that takes a minute, a page that does not hydrate in 30
seconds). Run it again by itself before reading anything into such a failure.

When the machine cannot be left idle, give the run fewer workers instead:
`PLAYWRIGHT_WORKERS=2 npm run test:e2e`. Unset, the count is Playwright's own
(half the cores), or 2 in CI. A higher number than that is a way to put the
suite under load on purpose, to see which tests depend on the machine.

Before the first test, every route the suite visits is opened once
(`playwright/global-setup.ts`): the dev server compiles a page the first time
it is asked for, and without this the first minute of a run is workers
waiting on pages that are still being built. It prints how long it took. If a
route does not hydrate within two minutes the run stops there and names the
route. `PLAYWRIGHT_WARMUP=0 npx playwright test playwright/drawer.spec.ts`
skips it, which is quicker for a run of one file.

A test waits for the page to hydrate before it presses anything, with
`waitForHydration` or `gotoHydrated` from `playwright/helpers/hydration.ts`.
It does not press, look for a second and press again: under load the second
press undoes the first. A test that is about speed times it in the page, from
the events' own times, never from how long the test process waited.

A failure that says a control is `inactive` where it should be focused is a
different thing, and worth finding. Modal, Drawer, SlideUp and BottomSheet
move focus to their first control a task after they open. A test that moves
focus itself as soon as the panel is visible can be first, and then loses it:
wait for focus to be inside the panel (`waitForFocusInside` in
`playwright/helpers/chaos-lab.ts`, or `toBeFocused()` on the control that
takes it) before you focus anything else in it.

A dev server started in a checkout under `.claude/worktrees/` watches no
files (`server.watch.ignored` in `vite.config.ts` matches the checkout's own
path): nothing another checkout does reloads its pages, and it does not pick up
your edits either. Restart it to see them.

## 2. Version and changelog

Bump `package.json` and move the `[Unreleased]` section under the new version
heading with today's date.

```sh
npm version <major|minor|patch> --no-git-tag-version
```

`npm version` also writes the new version into `.claude-plugin/plugin.json`.
Its `version` script is
`node scripts/sync-versions.js --stage`: the script sets the version in every
file on its list (`SYNCED_FILES`) and then runs `git add` on them. With
`--no-git-tag-version`, as above, `npm version` commits nothing, so the
file is left staged and goes into the release commit with `package.json`,
`package-lock.json` and the changelog. Without that flag, the commit and the
tag that `npm version` makes carry it.

The file describes the skill in `skills/zabi-components` to Claude Code, and
`tests/agent-skill.test.ts` and
`tests/sync-versions.test.ts` fail when it differs from the version in
`package.json`. After editing the version by hand, run
`node scripts/sync-versions.js`; with `--check` it writes nothing and exits 1
when a file is behind. A new file that states the version goes on that
script's list, not into a script of its own. `tests/sync-versions.test.ts`
runs `npm version` in a copy of these files, with the tag and without.

Judge the bump against **what is published on npm**, not against the previous
commit — a version prepared but never published means consumers skip it
entirely. Check with `npm view zabi-components version`. Removing an `exports`
subpath, renaming or removing a token the theme publishes, or regenerating the
ramps, is breaking for them even if it looks minor in the diff.

"A token the theme publishes" is every name in
`tests/__snapshots__/theme-token-names.snap.json`: the `--color-*` roles, the
`--zabi-*` ramps and the font, radius, shadow and z-index tokens. `THEMING.md`
documents them as the token API. `npm run test:themes` fails when one of those
names is missing from the built CSS, and refreshing the snapshots only ever
adds names, so the only way to remove one is to edit that file by hand. If a
commit does, the release is a major.

Props, exports and string keys have the same kind of list:
`tests/__snapshots__/public-surface.snap.json`, read by
`tests/public-surface.test.ts` in `npm test`. It records every component with
its prop names (props, snippets and callbacks, from the data `catalog.json` is
written from), the keys of `exports` and of `bin` in `package.json`, every
key of `ZabiStrings`, the object `ZabiStringsProvider` takes, every name each
entry point exports (`entries`: values and types, read from the index files
with the TypeScript checker) and every file under `dist/source` (`sources`). A recorded name
that is gone from the source fails the test. A new name fails it too, until it
is recorded:

```sh
npm run snapshot:surface
```

That only ever adds names. Taking one off the list is a hand edit of the
snapshot file, and a commit that does it makes the release a major. The list
does not see a prop's type or default, or the members of a union: those are
still judged by reading the diff.

The baseline of a major is recorded at its release commit. Until `x.0.0` is
published nothing on the list is promised yet, so a name removed while the
major is being prepared is taken off by recording the file again from nothing:

```sh
rm tests/__snapshots__/public-surface.snap.json && npm run snapshot:surface
```

Do that once, in the commit that sets the version to `x.0.0`, and not again
in that major.

### What a 10.x release may change

`CHANGELOG.md` states this at its top, where consumers read it. A release has to keep it:

- No breaking change to props, exports, tokens, string keys or documented data attributes in 10.x. If a change
  needs one, it waits for 11.0, or the old form stays next to the new one as a deprecated alias. The documented
  data attributes are the two tables under [Data attributes in THEMING.md](./THEMING.md#data-attributes), held to
  the source by `tests/data-attributes.test.ts`; a `data-*` attribute that is not there may change.
- No intentional change to how a component looks in 10.x.
- A deprecated name stays for one full major. One deprecated in 10.x is not removed in 11.0; it is still there in
  every 11.x release.
- An `onclose` reason may be added in a minor: the set of `reason` values can gain a member, and none is renamed
  or removed. Say so in the changelog entry, since code that branches on `reason` meets a value it does not know.
- A new callback takes one detail object, as `onclose({ reason })` does. The callbacks that take positional
  arguments today stay as they are: do not convert one in 10.x.
- The bins are exactly three, `zabi-codemod`, `zabi-theme` and `zabi-mcp`; the package has no bin under its own
  name, so `npx zabi-components` starts nothing. A flag or an exit code is not removed or given another
  meaning. The text they print may change. For `zabi-mcp` the same holds for the names of its tools (`TOOLS` in
  `mcp/tools.js`) and of their arguments, and for the resource addresses of `AGENTS.md` and `components/{Name}.md`:
  a tool or an optional argument may be added in a minor, none is renamed or removed. What a tool returns is
  documentation and changes with it.
- `catalog.json` (the `./catalog.json` export): its keys are only added to. Its values (type strings,
  descriptions, examples, `related` lists) are documentation and may change in any release.
- The docs in the package and on the site: `dist/docs/AGENTS.md` and `dist/docs/components/{Name}.md` keep their
  paths, and `/llms.txt`, `/llms-full.txt` and `/components/{Name}.md` keep their URLs. A guide's file name may
  change.

For every major:

- A codemod ships for whatever can be rewritten mechanically, and it reports the rest. A removal or rename goes
  into `codemod/` as a transform named after the major (`v10` is the first), with its cases in
  `tests/codemod.test.js`, in the commit that makes the change. When nothing in a major can be rewritten, its
  notes say so.
- The warnings for removed names last one major. The dev-build warnings for the names major N removed
  (`src/components/util/removed-props.ts` for 10.0) are deleted in N+1.0.

An accessibility fix that needs a markup change may land in a minor. List it in the changelog entry of that
release.

Grep the docs for the old version afterwards: `README.md` and `docs/` have
referred to versions that never reached npm.

`dist/docs/AGENTS.md`, `dist/docs/index.md` and `dist/docs/catalog.json` state
the version, read from `package.json` when they are generated. Build after the
bump, not before: `verify-build.js` fails when `catalog.json` is for another
version, and `npm publish` rebuilds through `prepublishOnly` in any case. The
site's `/llms.txt` states the version too, from the same field.

## 3. Publish

### Before publishing

**Commit the release.** `prepublishOnly` refuses to publish from a working
tree with a modified, staged or untracked file, so the version bump and the
changelog have to be in a commit first. What is published is then what gets
tagged.

**Check what npm has.** `npm view zabi-components version dist-tags` shows the
latest version and where each dist-tag points. On 2026-12-22 it showed
`latest: 9.1.0` and `next: 9.1.0`.

**All fixes go into 10.0.0.** There is no hurry to release it: a fix that is found before 10.0.0 is published goes
into it and is not kept for a later release.

**Publish in order.** Three publishes, in this order: 9.2.0, then a candidate
of 10.0.0, then 10.0.0. The steps below are written for the state of the
repository on 2026-12-23:

- `main` is at 9.1.0, the version npm has.
- Pull request #14 (branch `claude/trusting-cannon-bqy1bm`) is the 9.2.0
  release.
- Pull request #17 (branch `claude/release-10`) is the 10.0.0 release. It is
  stacked on that branch. Its version is 10.0.0 and its changelog already has
  the `[10.0.0]` heading. The move of the development tools to SvelteKit 3 and
  the SvelteKit 2 gate are part of it.

Step 0. Sign in, and register the names of the three bins and of the Svelte
CLI add-on.

```sh
npm login --registry https://registry.npmjs.org/
npm whoami --registry https://registry.npmjs.org/
```

`npm whoami` has to print the account that owns `zabi-components`.

`zabi-codemod`, `zabi-theme` and `zabi-mcp` are commands inside this package,
and none of the names is a package on npm (`zabi-codemod` and `zabi-theme`
answered 404 on 2026-12-22, `zabi-mcp` on 2026-12-23). `npx` followed by
one of those names alone, in a project that does not have `zabi-components`
installed, finds no local command and asks the registry for a package of that
name. Whoever registers the name decides what runs on that machine. The docs
give the form that names the package
(`npx -p zabi-components@10 zabi-codemod v10 src`), and
`tests/codemod-command.test.ts` keeps the bare codemod command out of them
(`tests/mcp.test.js` does the same for `zabi-mcp`), but a reader can still
type the short form. For `zabi-mcp` it matters more: the command sits in an
editor's MCP configuration and runs every time the editor starts. A placeholder package under each
name, published from the account that owns `zabi-components`, closes that. It
has a name, a version and a README, and no `bin`. Do this once, in an empty
folder outside the repository, for each of the three names:

```sh
mkdir zabi-codemod && cd zabi-codemod
npm init -y
npm pkg set version=0.0.1 description="Placeholder. The zabi-codemod command is part of the zabi-components package."
printf '%s\n' '# zabi-codemod' '' 'This name is reserved. The command is part of [zabi-components](https://www.npmjs.com/package/zabi-components):' '' '    npx -p zabi-components@10 zabi-codemod v10 src' > README.md
npm publish --access public --registry https://registry.npmjs.org/
cd ..
```

```sh
mkdir zabi-theme && cd zabi-theme
npm init -y
npm pkg set version=0.0.1 description="Placeholder. The zabi-theme command is part of the zabi-components package."
printf '%s\n' '# zabi-theme' '' 'This name is reserved. The command is part of [zabi-components](https://www.npmjs.com/package/zabi-components):' '' '    npx -p zabi-components zabi-theme' > README.md
npm publish --access public --registry https://registry.npmjs.org/
cd ..
```

```sh
mkdir zabi-mcp && cd zabi-mcp
npm init -y
npm pkg set version=0.0.1 description="Placeholder. The zabi-mcp command is part of the zabi-components package."
printf '%s\n' '# zabi-mcp' '' 'This name is reserved. The command is part of [zabi-components](https://www.npmjs.com/package/zabi-components):' '' '    npx -y -p zabi-components zabi-mcp' > README.md
npm publish --access public --registry https://registry.npmjs.org/
cd ..
```

`npm view zabi-codemod version`, `npm view zabi-theme version` and
`npm view zabi-mcp version` then print `0.0.1`.

`zabi-components-sv` is the fourth name. It is the package of the Svelte CLI
add-on in `sv-add/`, and the README of 10.0.0 gives `npx sv add
zabi-components-sv`, a command that downloads the package of that name and
runs it. The name answered 404 on 2026-12-23. The add-on itself can only be
published after 10.0.0, since it installs `zabi-components@^10.0.0` (Step 3,
item 6), and the candidate of Step 2 already carries the README. So reserve
the name now, with a placeholder that the Svelte CLI refuses to run: it has no
`sv` peer dependency and no `sv-add` keyword, so `sv add` stops with an error
and the CLI's list of add-ons does not show it.

```sh
mkdir zabi-components-sv && cd zabi-components-sv
npm init -y
npm pkg set version=0.0.1 description="Placeholder. The Svelte CLI add-on for zabi-components is published with zabi-components 10.0.0."
printf '%s\n' '# zabi-components-sv' '' 'This name is reserved for the Svelte CLI add-on of [zabi-components](https://www.npmjs.com/package/zabi-components). It is published together with zabi-components 10.0.0.' > README.md
npm publish --access public --registry https://registry.npmjs.org/
cd ..
```

`npm view zabi-components-sv version` then prints `0.0.1`.

Step 1. Publish 9.2.0.

1. Merge pull request #14 into `main`. The site deploys from `main` (§ 5) and
   shows 9.2.0 from that moment, so go on to the publish without a break.
2. Get the merge commit and install from the lockfile:

   ```sh
   git checkout main
   git pull origin main
   npm ci
   node -p "require('./package.json').version"
   ```

   The last command has to print `9.2.0`.

3. Run the gates by hand. At this commit `prepublishOnly` only builds, so the
   publish does not run them for you:

   ```sh
   npm run check
   npm test
   npm run test:themes
   npm run test:e2e
   npm run build:lib
   ```

   `git status` has to show nothing afterwards. The tools of 9.2.0 are on
   SvelteKit 2 and that commit has no `test:compat`, `test:codemod` or
   `test:mcp`.

4. Publish, then tag that commit:

   ```sh
   npm run publish:npm
   git tag -a v9.2.0 -m "Release 9.2.0"
   git push origin v9.2.0
   ```

   `npm view zabi-components version` now prints `9.2.0`.

Step 2. Publish a candidate of 10.0.0 and try it in an app.

1. Make a branch for the candidate from the release branch. It is thrown away
   afterwards and never merged, so the release branch stays at `10.0.0`. From
   here on the tools need Node 22.17 or newer (§ 1), and `npm ci` replaces the
   SvelteKit 2 tools Step 1 installed:

   ```sh
   git fetch origin
   git switch -c rc/10.0.0-rc.0 origin/claude/release-10
   npm ci
   npm version 10.0.0-rc.0 --no-git-tag-version
   git commit -am "chore: 10.0.0-rc.0"
   ```

2. Publish it with a tag of its own:

   ```sh
   npm publish --access public --registry https://registry.npmjs.org/ --tag next
   ```

   `--tag next` has to be typed: `publish:npm` has none, and without a tag the
   candidate would become `latest` (recent versions of npm refuse to publish a
   prerelease with no tag at all). `prepublishOnly` runs first, the same steps
   as for a release (listed under Publishing below): it stops when the tree has
   a change that is not in a commit, then runs `check`, `build:lib`, `test`,
   `test:themes`, `test:codemod` and `test:mcp`. `build:lib` writes `10.0.0-rc.0` into
   `dist/docs`, and `verify-build.js` checks it.

3. Tag the candidate and push the tag. The branch itself does not have to be
   pushed:

   ```sh
   git tag -a v10.0.0-rc.0 -m "Release 10.0.0-rc.0"
   git push origin v10.0.0-rc.0
   ```

4. Try it in one real app that is on 9.2.0 and has no deprecation warnings
   left, from that app's folder:

   ```sh
   npx -p zabi-components@next zabi-codemod v10 src --dry
   npx -p zabi-components@next zabi-codemod v10 src
   npm install zabi-components@next
   npx -p zabi-components@next zabi-codemod v10 src --check
   ```

   The docs give the codemod command with `@10`, which does not match a
   prerelease; `@next` does, and only until 10.0.0 is out.

5. Try it in the example app of this repository as well: it is the code of
   the form-validation guide, built against the published candidate.

   ```sh
   cd examples/form-validation
   npm install zabi-components@10.0.0-rc.0
   npm run check && npm run build
   cd ../..
   git status --short examples/form-validation
   git checkout -- examples/form-validation/package.json
   ```

   The one `npm install` installs everything: the example asks for
   `zabi-components@^10.0.0`, which npm cannot resolve before 10.0.0 is out
   and which a prerelease does not match, so the candidate is named. That
   writes the candidate's version into the example's `package.json`; the last
   line puts it back. `git status` then shows nothing: the example's own
   `.gitignore` covers what the install and the build leave (`node_modules`,
   `.svelte-kit`, `build` and a `package-lock.json`, which the example does
   not have in the repository). The example is a SvelteKit 2 app; its README
   says what it takes to run it on SvelteKit 3.

6. The candidate passes when the last command of item 4 exits 0, the example
   app checks and builds, and the app's own checks
   (its type check, its tests, its build) pass on `@next`. Go through
   "What looks different" in `docs/MIGRATING-10.md` in the running app as well.
   If something fails because of the library, fix it on `claude/release-10`,
   make a branch `rc/10.0.0-rc.1` from it in the same way and publish
   `10.0.0-rc.1`. Repeat until a candidate passes.

Step 3. Publish 10.0.0.

1. On the release branch, before anything is merged, run the gates that
   `prepublishOnly` does not hold, and then a dry run of the publish:

   ```sh
   git switch claude/release-10
   git pull origin claude/release-10
   npm ci
   npm run test:e2e
   npm run test:compat
   npm publish --dry-run --access public --registry https://registry.npmjs.org/
   ```

   `test:compat` is the SvelteKit 2 gate (§ 1): it packs this commit and
   installs it in a SvelteKit 2 app at the floor and at the newest SvelteKit 2.
   If it prints that a package now resolves to another version and still
   passes, run it once more with `--update-locks` and commit `compat/locks`.
   The dry run goes through `prepublishOnly` and lists the tarball without
   sending it.

2. If today is not the date under the `[10.0.0]` heading in `CHANGELOG.md`,
   set it to today in a commit on the release branch.
3. Merge the release pull request (#17) into `main` only when you are ready to
   publish: the site shows 10.0.0 as soon as it is merged (§ 5).
4. Publish at once, from the merge commit, then tag it:

   ```sh
   git checkout main
   git pull origin main
   npm ci
   node -p "require('./package.json').version"
   npm run publish:npm
   git tag -a v10.0.0 -m "Release 10.0.0"
   git push origin v10.0.0
   ```

   The version printed has to be `10.0.0`. Push the one tag by name, not
   `--tags`: the candidate branches have left tags of their own, already
   pushed, and any other local tag would go out with them.

5. `npm view zabi-components version dist-tags` now shows `latest: 10.0.0`.
   Remove the `next` tag (below) and delete the `rc/` branches.

6. Publish the Svelte CLI add-on, from the same commit. It comes after the
   library because a project it sets up installs `zabi-components@^10.0.0`,
   which npm cannot resolve before item 4:

   ```sh
   cd sv-add
   npm ci
   npm test
   npm pack --dry-run
   npm publish --access public --registry https://registry.npmjs.org/
   cd ..
   ```

   `npm pack --dry-run` has to list `index.js`, `stylesheet.js`, `range.js`,
   `README.md`, `LICENSE` and `package.json`, and nothing else. `npm view zabi-components-sv
   version` then prints `10.0.0`. Try it once in a new project:

   ```sh
   npx sv create try-zabi --template minimal --types ts --add tailwindcss zabi-components-sv
   ```

   More under "The Svelte CLI add-on" below.

7. The skill (`skills/zabi-components`) and the plugin manifests need no
   publish. `npx skills add sabnor/zabi-components` and `/plugin marketplace add
   sabnor/zabi-components` read the repository's default branch, so they work
   from the merge in item 3. Check once that `npx skills add
   sabnor/zabi-components --list` finds one skill.

9.2.0 goes first because the way from 9 to 10 goes through it: every name
10.0 removes is deprecated in 9.2.0 with its replacement next to it, and
`docs/MIGRATING-10.md` starts with `npm install zabi-components@9.2.0`. While
npm's latest 9.x is 9.1.0, that command fails and an app has no version on
which both names work.

The candidate comes before 10.0.0 because the promise about what a 10.x
release may change starts at 10.0.0 and does not cover a prerelease. A fault
found in a candidate costs another candidate (`10.0.0-rc.1`); the same fault
found after 10.0.0 costs a deprecation that is carried through two majors.

The candidate is published from a branch of its own, not from `main` and not
from the release branch. The site prints `package.json`'s version (§ 5), and
`10.0.0-rc.0` next to the install command would send
`npm install zabi-components` readers to a version `latest` does not give
them. The surface snapshot (§ 2) was recorded from nothing in the commit that
set `10.0.0`; when a name is taken out between a candidate and the release,
record it from nothing once more in that commit, and not again after 10.0.0 is
published.

**An older line published after a newer one needs `--tag`.** `publish:npm` is
`npm publish` with no `--tag`, and npm then moves `latest` to whatever was
published last, whatever its number. Publishing 9.2.0 and later 10.0.0 with
`npm run publish:npm` is right both times. Publishing a 9.x release once
10.0.0 is out is not: `npm install zabi-components` would give 9.x again. For
that case name a tag of the line:

```sh
npm publish --access public --registry https://registry.npmjs.org/ --tag v9
```

If `latest` has been moved back by mistake, point it at the newest version
again:

```sh
npm dist-tag add zabi-components@10.0.0 latest --registry https://registry.npmjs.org/
```

**The `next` tag.** Today it points at 9.1.0, the same version as `latest`,
left from the alphas of 9.1.0. Publishing the candidate with `--tag next`
moves it to `10.0.0-rc.0`. Once 10.0.0 is out, `next` is behind `latest`
again, and `npm install zabi-components@next` should not give an older
version than `latest` does. Remove it then, and add it back with the next
prerelease:

```sh
npm dist-tag rm zabi-components next --registry https://registry.npmjs.org/
```

### The Svelte CLI add-on

`sv-add/` is a second npm package, `zabi-components-sv`: the add-on that
`npx sv add zabi-components-sv` runs. It is not in the tarball of
`zabi-components` and has a `package.json`, a lockfile and a version of its
own. The Svelte CLI downloads a community add-on from npm and imports it; an
add-on has to have `sv` as a peer dependency and the `sv-add` keyword, and
nothing in its `dependencies` is installed when it runs
(<https://svelte.dev/docs/cli/community>). Ours imports only `sv` and has no
build step.

What it does is the "with Tailwind" set-up of
`src/lib/agent-docs/guides/getting-started.md`. `tests/sv-add.test.ts`, in
`npm test`, fails when the two differ: when the imports it writes are not the
guide's, when its `@lucide/svelte` range is not the library's, or when its
major is not the library's.

Its own tests need `sv`, which the library does not depend on, so they run
from its folder and are not part of `npm test`:

```sh
cd sv-add
npm ci
npm test
```

They scaffold SvelteKit and plain Vite projects with `sv/testing`, in the
system's temporary folder, apply the add-on and read the files it wrote.

Publish it again:

- with every new major of the library, in the same sitting and after the
  library: set its version to `x.0.0` (`npm version x.0.0 --no-git-tag-version`
  in `sv-add/`), since the major of the add-on is the major it installs;
- when the getting-started guide changes what an app has to set up;
- when a new major of `sv` changes the add-on API. `peerDependencies.sv` names
  the version it was tested with, and the CLI warns a user whose `sv` has
  another major.

A minor or patch of the library needs no new add-on: it installs `^x.0.0`.

### Publishing

```sh
npm run publish:npm
```

Sign in first (step 0 above).

`prepublishOnly` runs before the tarball is made, in this order:

1. `check:clean-tree`: stops if `git status` shows any change that is not in
   a commit.
2. `check`
3. `build:lib`, so the tarball is always rebuilt from source
4. `test`
5. `test:themes`
6. `test:codemod`
7. `test:mcp`
8. `check:clean-tree` again: a build or a test that rewrote a tracked file
   stops the publish here.

The tests come after the build because some of them read `dist`. It takes
several minutes; a failure in any step stops the publish and nothing is sent.
A unit test that times out because the machine is busy with something else
stops it as well: publish from a machine that is otherwise idle.
Playwright is not part of it: run `npm run test:e2e` by hand (§ 1).
`npm run build:lib` alone still only builds.

`npm publish --dry-run` runs all of the above and then lists the tarball
without sending it.

A local publish omits `--provenance`, which needs CI's OIDC — harmless, it only
means no verified-build badge on npm.

## 4. Tag and push

```sh
git tag -a v<version> -m "Release <version>"
git push origin v<version>
```

Tag the commit that was published, and push that one tag by name. Nothing is
triggered by the tag; it is for the record. A merge to `main` does deploy the
site (§ 5).

## 5. Deploy the site

The Vercel project is connected to the GitHub repository. Every merge to
`main` makes a production deployment, and every pull request gets a preview
deployment. Nothing has to be run by hand, and nothing can be held back by not
running it.

The consequence is for the order of a release. The landing page prints
`package.json`'s version next to the install command, and `/llms.txt` states it
too. As soon as a version bump is on `main`, the site shows that version,
whether or not npm has it. So `main` must not carry a version that is not on
npm for longer than the publish takes:

1. Keep the version bump in the release pull request.
2. Merge it only when you are ready to publish.
3. Publish at once (§ 3), from the merge commit.

Two ways to take that timing out of it, neither of which needs CI. Neither is
set up; they are for the owner to choose between:

- **A production branch other than `main`.** In the Vercel project's settings
  (Git, Production Branch), name a branch such as `production`. A merge to
  `main` then makes a preview only, and the site changes when that branch is
  moved to the published commit: `git push origin "v<version>^{}:refs/heads/production"`.
- **An `ignoreCommand` that waits for npm.** A `vercel.json` with an
  `ignoreCommand` lets a build be skipped: Vercel runs the command, skips the
  build when it exits 0 and builds when it exits 1. One that exits 0 while
  `npm view zabi-components version` differs from `package.json`'s `version`
  holds the site at the last published version. The production deployment for
  the release then has to be started again after the publish (Redeploy in the
  dashboard, or `vercel deploy --prod`), because nothing is pushed at that
  moment. It also holds back every docs-only merge made between the bump and
  the publish, and it has to let preview deployments through
  (`VERCEL_ENV` is `preview` for those).

The site build is `npm run build:site` (wired to Vercel through the
`vercel-build` script). It builds Storybook first and copies it into
`static/storybook`, which is what the Storybook links in the top bar, the footer
and the docs open. If the project's Build Command is overridden in the Vercel
dashboard, set it to `npm run build:site`, or those links will 404.

## Registry note

`.npmrc` pins this project to `registry.npmjs.org`. Do not remove it. Without
it, a global registry setting (a work Artifactory, say) gets baked into
`package-lock.json`'s `resolved` URLs, which leaks an internal hostname into this
public repo and breaks any build without credentials for that registry.
