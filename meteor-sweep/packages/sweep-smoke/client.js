import { Meteor } from 'meteor/meteor';

async function waitFor(condition, message) {
  const deadline = Date.now() + 10_000;
  while (!await condition()) {
    if (Date.now() >= deadline) throw new Error(message);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
}

Meteor.startup(async () => {
  try {
    if (!Meteor.isTauri) throw new Error('Expected the Tauri webview');
    const app = window.__TAURI__.window.getCurrentWindow();
    const control = () => document.querySelector('button[aria-label="Toggle fullscreen"]');
    await waitFor(control, 'The app did not render its fullscreen control');

    // Click through the app, then read the actual window state over Tauri IPC.
    const initial = await app.isFullscreen();
    for (const expected of [!initial, initial]) {
      control().click();
      await waitFor(() => app.isFullscreen().then(value => value === expected),
        `Tauri did not report fullscreen=${expected}`);
    }
    Meteor.call('sweepSmoke.result', null);
  } catch (error) {
    Meteor.call('sweepSmoke.result', String(error));
  }
});
