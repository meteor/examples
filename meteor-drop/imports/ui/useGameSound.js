import { useCallback, useEffect, useRef, useState } from 'react';

const NOTES = {
  start: [523, 784],
  player: [784, 523],
  rival: [659, 392],
  win: [523, 659, 784, 1047],
  loss: [392, 330, 262],
};

function play(context, cue) {
  if (context?.state !== 'running' || !NOTES[cue]) return;

  NOTES[cue].forEach((frequency, index) => {
    const at = context.currentTime + index * 0.105;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0.035, at);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.15);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.15);
  });
}

export function useGameSound() {
  const audio = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const playCue = useCallback((cue) => play(audio.current, cue), []);

  useEffect(() => () => {
    void audio.current?.close();
    audio.current = null;
  }, []);

  async function toggle() {
    // Audio must start from a user gesture in the native WebView.
    try {
      audio.current ??= new AudioContext();
      if (enabled) {
        await audio.current.suspend();
      } else {
        await audio.current.resume();
        playCue('start');
      }
      setEnabled(!enabled);
    } catch (error) {
      console.warn('Sound effects unavailable', error);
    }
  }

  return { enabled, toggle, playCue };
}
