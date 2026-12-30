# Meteor Sweep

Clear a landing zone in a meteorite field. Play solo, or share a six-character
room code so a friend can help from a browser. Both players see the same flags,
revealed tiles, timer and remaining scan.

This **Meteor + Tauri** example uses the same React and Rspack client on
desktop, Android, iOS and the web. The native apps serve bundled assets,
so you can keep playing solo if the server goes away. Co-op needs DDP.

## Run from a checkout

Use the **experimental Meteor source checkout with `packages/tauri`**.
The repository's Meteor 3.6.1 release pin alone cannot run this example.
The checkout supplies the unpublished `@meteorjs/tauri` package and matching
`@meteorjs/rspack`. For native apps, also install stable Rust and the
[Tauri prerequisites for your OS](https://v2.tauri.app/start/prerequisites/).

From `meteor-sweep/`, with Node, npm and `tar` on your path:

```sh
export METEOR_CHECKOUT_DIR=/path/to/meteor
"$METEOR_CHECKOUT_DIR/meteor" --help
npm run setup:checkout
npm run desktop -- --port 3395
```

In PowerShell, set `$env:METEOR_CHECKOUT_DIR` and use `meteor.bat` instead.
The launcher also accepts `METEOR_CHECKOUT` and otherwise looks for a sibling
`meteor` repository. The setup command runs `npm ci` and unpacks both checkout
packages into `node_modules`. Repeat it after changing checkout packages or
running `npm ci`. No machine-specific paths go into the lockfile.

The desktop launcher selects **one** target for the host: `tauri-macos`, `tauri-linux`
or `tauri-windows`. The first run generates the ignored `src-tauri/` project
and compiles Rust. The Meteor server can be ready before the window opens.
From the examples repository root, the equivalent launch command after setup
is `npm run run:desktop:meteor-sweep -- --port 3395`.

To play in a browser alone, use `npm start -- --port 3395` instead. For co-op
with a native player, open **the existing server** at
<http://127.0.0.1:3395/> in the browser. Stop the development run before packaging.

### Android and iOS

After `npm run setup:checkout`, pick one target. Use the Android SDK, NDK
and JDK with `ANDROID_HOME`, `NDK_HOME`, `JAVA_HOME` and `adb` on your path.
Start an emulator, then run:

```sh
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
npm run android -- --port 3395 --mobile-server=http://10.0.2.2:3395
```

For iOS, install Xcode, XcodeGen, CocoaPods and the remaining Tauri iOS
prerequisites on macOS. Boot a simulator and use its name:

```sh
rustup target add aarch64-apple-ios aarch64-apple-ios-sim x86_64-apple-ios
METEOR_TAURI_IOS_DEVICE="iPhone 17" npm run ios -- --port 3395 --mobile-server=http://127.0.0.1:3395
```

`METEOR_TAURI_ANDROID_DEVICE` selects an Android device by name. Use a
reachable backend URL on physical devices. These scripts run `tauri-android`
and `tauri-ios`. Tauri creates `src-tauri/gen/android/` and `src-tauri/gen/apple/`
on demand. A project with Capacitor installed can still use `android` and
`ios` independently. This game only needs Tauri.

## Play

The opening scan clears a patch around the landing site. Each number counts
meteorites in the surrounding eight tiles. Reveal every safe tile to win.

| Action | Controls |
| --- | --- |
| Reveal | Click a covered tile. Click a numbered tile with enough flags to open its other neighbors. A misplaced flag can end the round. |
| Mark or unmark | Right click, press `F` on the focused tile, or switch to Flag mode. |
| Navigate | Arrow keys, then Enter or Space to use the selected tool. |
| Orbital scan | Press `S` or click Scan to uncover a safe, unmarked tile once per round. |
| Restart | Press `R` or click the helmet. In co-op this restarts the shared field for everyone. |

Select **Co-op → Create room**. Enter the code in **Co-op → Join room** on
the second client. Anyone with the code can play. The room expires after
24 hours of inactivity. Leave via the room code button to return to solo play.

## What to inspect

- [`imports/game/field.mjs`](imports/game/field.mjs) implements the same rules
  for local play and server-side co-op. Three difficulty levels change the
  field size and meteorite density.
- [`server/main.js`](server/main.js) validates and rate-limits moves. A MongoDB
  revision check prevents concurrent moves from overwriting one another. The
  room publication sends visible cells, never the hidden solution.
- [`imports/ui/App.jsx`](imports/ui/App.jsx) subscribes to one room and saves
  the solo board and active room code in `sessionStorage` across page reloads.
  Closing the window ends the local session.
- [`tauri.config.cjs`](tauri.config.cjs) preserves the Meteor loopback origin
  and adds title and fullscreen permissions on desktop. On mobile,
  **Online → Native app** reads the actual version through Tauri IPC.
  [`imports/ui/runtime.js`](imports/ui/runtime.js) checks `Meteor.isTauri`
  and `Meteor.tauriPlatform` before calling window APIs. The browser
  uses its own title and fullscreen APIs.
- Click **Online** or **Offline** to inspect the runtime, DDP status, web
  client version and current session. The help button explains the controls.

## Try a live web update

1. Launch a native app, create a room and join it from a browser.
   Flag a tile in the browser and check that it appears in the app.
2. Change `clientVersion` from `v1` to `v2` in `imports/ui/runtime.js` and save.
3. After the native webview reloads, open **Online**. Check the Tauri platform,
   **Connected**, `v2` and the same room code. The flag should still be there.
4. Use Scan in the app. The browser's scan count should drop to zero.

The webview receives the new client through Meteor Hot Code Push. Changing
Rust code, capabilities or the packaged backend URL requires a new binary.

## Package for this host

```sh
npm run package:desktop -- ../sweep-release --server=http://127.0.0.1:3395
"$METEOR_CHECKOUT_DIR/meteor" run --production --exclude-archs web.browser.legacy --port 3395
```

Open the artifact under `../sweep-release/tauri-<host>/`. The second command
serves the local production-mode backend, including the native web program
needed for updates. For distribution, use an HTTPS backend with the same
`.meteor/.id` and native target, build the backend with `--server-only`, and
handle signing on the target OS. Generated native files are disposable in
this example. Track `src-tauri/` and its Cargo lockfile in an app you maintain.

For an x86_64 emulator or Intel iOS simulator, try these local debug builds:

```sh
METEOR_TAURI_ANDROID_TARGET=x86_64 npm run package:android -- ../android-out --debug --server=http://10.0.2.2:3395
METEOR_TAURI_IOS_TARGET=x86_64 npm run package:ios -- ../ios-out --debug --server=http://127.0.0.1:3395
```

The APK goes in `../android-out/tauri-android/` and the simulator `.app` in
`../ios-out/tauri-ios/`. Use `aarch64-sim` for Apple Silicon simulators.

## Tests

```sh
npm test
npx playwright install chromium
npm run e2e:headless
```

Node covers the shared game rules. Playwright covers input, session recovery,
and two clients talking to a real Meteor server, including rejected moves and
the publication's hidden data. It starts the server on port 3395 after checkout
setup, or uses `SWEEP_URL=http://127.0.0.1:3395` if you already have one running.

### Desktop smoke test

Quit any running copy of Meteor Sweep and stop the development server. Run
this from a graphical desktop with the native prerequisites installed:

```sh
npm run test:desktop
```

The test opens a real Tauri window, clicks the game's fullscreen button twice
and checks both transitions with Tauri's `isFullscreen()` API. The window
returns to its initial state and closes. Only this command adds the
[smoke package](packages/sweep-smoke) to the app. It reports the result over
DDP to a one-shot server on `127.0.0.1:3415`. A missing window fails the test
even if the backend starts. Use the [live update exercise](#try-a-live-web-update)
when changing the desktop update path.

### Mobile smoke, Hot Code Push and offline restart

Use [Maestro](https://docs.maestro.dev/) and Playwright Chromium with an
installed debug build from the packaging commands above. Keep the emulator or
simulator booted. Stop the development server and use the device serial from
`adb devices` or the simulator UDID from `xcrun simctl list devices booted`.
Run one of these pairs with your own device ID:

```sh
adb -s "$ANDROID_SERIAL" install -r ../android-out/tauri-android/*.apk
npm run test:mobile -- Android "$ANDROID_SERIAL" 3395

xcrun simctl install "$IOS_UDID" "../ios-out/tauri-ios/Meteor Sweep.app"
npm run test:mobile -- iOS "$IOS_UDID" 3395
```

Use the port embedded in the installed app. The runner starts a production-mode
backend in a temporary copy with a separate database. Both platforms use the
same three [Maestro flows](e2e/native):

1. `online.yaml` checks the platform, Tauri `getVersion()`, DDP and `v1`,
   then creates a room and consumes its scan.
2. A browser joins that exact room, sees the scan and flags a tile. The runner
   changes the temporary client's version. `updated.yaml` verifies `v2` in
   the same running app, with the original code, flag and consumed scan.
3. The runner stops Meteor. `offline.yaml` cold-starts the app, checks that
   the confirmed `v2` survived and uses a solo scan while disconnected.

To run the checks manually, set `DEVICE` and `PLATFORM` (`Android` or `iOS`).
Start the backend on the packaged port and run the first flow. Join the
displayed room from a browser, flag a tile, and make the live web update
described above. Pass that same six-character code as `ROOM` to the second
flow. Stop the backend before running the last flow.

```sh
maestro --device "$DEVICE" test -e PLATFORM="$PLATFORM" e2e/native/online.yaml
maestro --device "$DEVICE" test -e PLATFORM="$PLATFORM" -e ROOM="$ROOM" e2e/native/updated.yaml
maestro --device "$DEVICE" test -e PLATFORM="$PLATFORM" e2e/native/offline.yaml
```
