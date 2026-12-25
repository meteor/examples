# Native example tests and showcase recordings

Playwright checks the packaged [Electron apps](#test-the-desktop-zips).
Maestro runs Android and iOS smoke tests and records mobile showcase flows.

## Mobile prerequisites

- Meteor `capacitor-integration` checkout with Capacitor 9 and support for the packed companion dependency
- Node.js 24+, JDK 21, Android Studio 2026.1.4+ and Android SDK 37 for Android
- Xcode 27+ for iOS, with an installed simulator runtime
- Maestro CLI
- Android emulator or iOS Simulator

In a fresh checkout the launcher generates Capacitor 9 projects directly,
including the Swift Package Manager project for iOS. Barcode Scanner and
the icon generator both use their independent major 4. If you have an
older generated project with custom native changes, follow the
[upstream upgrade guide](https://capacitorjs.com/docs/updating/9-0) separately.
The launcher preserves existing native projects.

Set checkout binary when needed:

```sh
export METEOR_CHECKOUT=/path/to/meteor
export METEOR_BIN="$METEOR_CHECKOUT/meteor"
export PATH="$METEOR_CHECKOUT:$PATH"
```

## Run or package a desktop app

Use the examples branch `feat/capacitor-desktop-examples` and the Meteor
checkout on `capacitor-electron`. The qualified host is macOS arm64.
From the examples repository root:

```sh
export METEOR_CHECKOUT=/path/to/desktop-enabled/meteor
export METEOR_BIN="$METEOR_CHECKOUT/meteor"
npm run run:native:stock-scanner -- electron
npm run run:native:civic-snap -- electron
npm run run:native:meteor-drop -- electron
```

Run one command at a time, or pass `-- --port 3100` to use another port.
The launcher packs `@meteorjs/capacitor@0.2.0-alpha.3` and
`@meteorjs/rspack@3.1.0-beta.0` from the checkout and installs them without saving
tarball paths. Run the launcher again after `npm ci`. A registry-only
install does not supply the desktop bridge. The app locks Capacitor 9.0.0
and the Capawesome adapter 0.2.3; its `electron/` project locks Electron
45.6.0 and uses the existing app icon. No mobile SDK is required for Electron.
To run Android or iOS with this same checkout, set
`METEOR_CAPACITOR_BRANCH=capacitor-electron` for the mobile launcher.

After the launcher has installed the checkout packages, the normal Meteor
commands work from the app directory. For example:

```sh
cd stock-scanner
"$METEOR_BIN" run electron
# Or load the development server directly for React Fast Refresh:
METEOR_CAPACITOR_MODE=livereload "$METEOR_BIN" run capacitor:electron
# Build the desktop ZIP and the server for your deployment:
"$METEOR_BIN" build ../stock-dist --platforms=electron --server=https://stock.example.org
```

The ZIP is in `../stock-dist/electron/`. Deploy the server separately at
the URL passed to `--server` (HTTP on loopback also works for a local test).
Include `web.browser` in `--platforms=electron,web.browser` if the same
deployment should also serve a browser client at `/`.
For a backend-only build from the same source, run
`"$METEOR_BIN" build ../stock-server --platforms=electron --server-only`. Keep `.meteor/.id`,
`meteor.electron` and the tracked `electron/` files with the backend source
so it can serve compatible renderer updates. Desktop HCP uses the existing
update dialog; Fast Refresh only applies to direct-server development.

## Test the desktop ZIPs

On macOS with Node 26 and `METEOR_CHECKOUT` set as above, run from the examples root:

```sh
npm run test:native:electron
```

Each app builds and launches from its ZIP with a fresh profile and no backend.
Playwright checks the native app ID and one desktop behavior: resizing into
keyboard navigation (Meteor Drop), keyboard entry without a camera scanner
(Stock Scanner), or attaching a file from disk (Civic Snap). The apps run
one at a time. Meteor core tests packaged Hot Code Push against a real server.

## Run Web Checks

```sh
npm run test:mobile-examples
```

This installs each app and fresh archives of both checkout npm packages through
the checkout Meteor binary, then runs lint, Meteor method tests, and Playwright
web E2E with `CI=1`.

## Run Native Apps

Clone matching branches and initialize Meteor once:

```sh
mkdir meteor-native-workspace
cd meteor-native-workspace
git clone --branch feat/capacitor-mobile-examples https://github.com/meteor/examples.git examples
git clone --recursive --branch capacitor-integration https://github.com/meteor/meteor.git meteor
cd meteor
./meteor --help
export METEOR_CHECKOUT="$PWD"
export METEOR_BIN="$METEOR_CHECKOUT/meteor"
cd ../examples
```

For an existing Meteor checkout, run `git submodule update --init --recursive`
in it first. Start an Android emulator in Android Studio or an iOS Simulator
in Xcode before launching an example:

```sh
npm run run:native -- stock-scanner ios
npm run run:native -- civic-snap android -- --mobile-server http://10.0.2.2:3000
npm run run:native -- meteor-drop ios
```

App-specific shortcuts accept the platform as their first argument:

```sh
npm run run:native:stock-scanner -- android
npm run run:native:civic-snap -- ios
npm run run:native:meteor-drop -- android
```

The launcher verifies the `capacitor-integration` checkout, installs app
dependencies and fresh archives of `meteor-capacitor` and `meteor-rspack`, adds a
missing platform, then starts `meteor run <platform>`. It uses the checkout's
npm throughout and preserves app manifests and lockfiles. Rerun it after editing
either checkout npm package. It never switches branches or removes native projects.

The first run can take several minutes. Open **System information** in the app
and check **Native ready** and **DDP connected** before continuing.

The launcher does not force a build mode. Meteor defaults to development; pass
`-- --production` when validating a production bundle. Native mode remains
bundled unless `METEOR_CAPACITOR_MODE=livereload` is set, so development and
production bundles can both start from local assets and use HCP.

Each official native example registers a Meteor reload migration gate before
mounting its UI. HCP downloads remain pending until the user confirms the global
update dialog; dismissing the dialog never refreshes the active WebView.

Runner options must appear before Meteor options. Unknown options after the app
and platform, including options left after npm consumes `--`, pass unchanged to
`meteor run`. A second separator remains supported:

```sh
npm run run:native:stock-scanner -- ios -- --port 3100
METEOR_CAPACITOR_MODE=livereload npm run run:native -- meteor-drop android -- --mobile-server http://10.0.2.2:3000
METEOR_CAPACITOR_TARGET="DEVICE_ID" npm run run:native -- stock-scanner ios
npm run run:native -- civic-snap ios --skip-install --skip-link --dry-run
```

Use `METEOR_CHECKOUT` or `--meteor-checkout` for another local checkout.
`METEOR_BIN` alone derives its checkout from the binary's parent directory; when
both environment variables are set, they must identify the same checkout. Use
`METEOR_CAPACITOR_BRANCH` or `--expected-branch` when its branch has another
name. `--skip-branch-check` permits an intentional detached or alternate
checkout. Run `npm run run:native -- --help` for the full interface.

Before launch, the runner also applies app-declared native requirements to the
generated project: Stock Scanner's Android SDK floor and camera permissions,
plus Stock Scanner and Civic Snap iOS usage descriptions and Civic Snap Android
location permissions.

## Run Native Smoke

Stock Scanner creates a unique SKU for each flow run, so its low-stock assertion
continues to test the newly created item when the server already has demo data.
Meteor Drop checks the game grid by its HTML id on Android and its accessible
name on iOS, matching the hierarchy each platform exposes to Maestro.

In one terminal, start the target app:

```sh
npm run run:native:stock-scanner -- android
```

In another terminal from repository root:

```sh
npm run test:native:stock-scanner:android
npm run test:native:civic-snap:android
npm run test:native:meteor-drop:android
npm run test:native:stock-scanner:ios
npm run test:native:civic-snap:ios
npm run test:native:meteor-drop:ios
```

Flows avoid camera, barcode, geolocation, notification, and share prompts. They
open each app's **System information** screen to assert version/runtime markers,
DDP connection, and the deterministic Hot Code Push preview. They then return to
the primary workflow for a short touch interaction inside the web view. Meteor
Drop plays a deterministic four-move win against the CPU, verifies Records,
toggles DDP, previews HCP, and creates a live room.

## Record Showcase Media

Set an output library outside the examples checkout. The runner rejects paths
inside this repository.

```sh
export NATIVE_SHOWCASE_OUTPUT_DIR=/absolute/path/to/native-app-showcase

npm run record:native:stock-scanner:ios
npm run record:native:civic-snap:ios
npm run record:native:meteor-drop:ios
```

Android variants use the same command names with `:android`. The native app must
already be installed, openable by its app ID, and connected to its Meteor server.
`MAESTRO_DEVICE`, `MAESTRO_IOS_DEVICE`, and `MAESTRO_ANDROID_DEVICE` can select a
specific simulator or emulator.

Each successful run creates:

```text
<output>/<app>/videos/<app>-<platform>.mp4
<output>/<app>/screenshots/<app>-<platform>-poster.png
<output>/<app>/runs/<timestamp>-<platform>/
<output>/manifest.json
```

The timestamped run contains the original capture, poster, JUnit report, Maestro
debug output, and logs. A failed run stays in `runs/` and never replaces the
latest stable video or poster.

Add `--keep-run` to retain a successful recording only in its timestamped run.
This leaves stable media and `manifest.json` unchanged:

```sh
node native-tests/scripts/record-showcase.js --app=meteor-drop --platform=ios --keep-run
```

Use `--flow=/absolute/path/to/flow.yaml` to record an alternate approved
showcase journey without changing the app's default showcase flow.

### Record a real Meteor Drop HCP install

Keep `meteor run ios` active for this whole sequence. First deploy the baseline
bundle and position the installed app on its Play screen:

```sh
maestro test --platform ios --device "$MAESTRO_IOS_DEVICE" \
  native-tests/flows/showcase/meteor-drop-real-hcp-baseline.yaml
```

Change the Play page tagline in
`meteor-drop/imports/ui/pages/PlayPage.jsx` to `Meteor Drop updated live!`.
Wait for Meteor to rebuild, then verify the native update dialog without
relaunching the app:

```sh
maestro test --platform ios --device "$MAESTRO_IOS_DEVICE" \
  native-tests/flows/showcase/meteor-drop-real-hcp-prepare.yaml
```

Record the open dialog, install action, native refresh, and changed tagline:

```sh
node native-tests/scripts/record-showcase.js \
  --app=meteor-drop \
  --platform=ios \
  --device="$MAESTRO_IOS_DEVICE" \
  --flow="$PWD/native-tests/flows/showcase/meteor-drop-real-hcp-capture.yaml" \
  --keep-run \
  --output-dir="$NATIVE_SHOWCASE_OUTPUT_DIR"
```

Do not relaunch between the client change and the install: launch can consume
the pending bundle before the Install action is shown. After the updated tagline
appears, stop and relaunch the app without clearing its state. Check that the
updated tagline and **Play vs CPU** still appear. Then restore the original
source, wait for the next update, install it, and verify **Connect four meteors
before your rival.** The same sequence works with an Android device and
`--platform android`.
