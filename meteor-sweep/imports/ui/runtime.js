import { Meteor } from 'meteor/meteor';

export const clientVersion = 'v1';
const mobileName = { ios: 'iOS', android: 'Android' }[Meteor.tauriPlatform];
export const mobile = Meteor.isTauri && Boolean(mobileName);
export const desktop = Meteor.isTauri && !mobile;
export const runtimeName = mobile ? `Tauri ${mobileName}` : desktop ? 'Tauri desktop' : 'Web browser';

export async function nativeVersion() {
  if (Meteor.isTauri) return window.__TAURI__.app.getVersion();
}

function currentWindow() {
  return window.__TAURI__.window.getCurrentWindow();
}

export async function setWindowTitle(title) {
  document.title = title;
  if (desktop) await currentWindow().setTitle(title);
}

export async function toggleFullscreen() {
  if (desktop) {
    const app = currentWindow();
    await app.setFullscreen(!await app.isFullscreen());
  } else if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else {
    await document.documentElement.requestFullscreen();
  }
}

let audio;
const notes = {
  reveal: [430, 640], flag: [740], scan: [500, 700, 1000],
  restart: [600, 800], won: [520, 660, 780, 1040], lost: [220, 165, 110, 82],
};

export function playTone(action) {
  if (!window.AudioContext) return;
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
  notes[action].forEach((frequency, index) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const at = audio.currentTime + index * 0.075;
    oscillator.type = 'triangle';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.09, at);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.13);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.14);
  });
}
