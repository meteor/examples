import React from 'react';

export function Wordmark() {
  return (
    <span className="wordmark">
      <span className="sprite sprite--comet" aria-hidden="true" />
      <img src="/arcade/title.png" alt="Meteor Drop" />
    </span>
  );
}

// Uppercase stars trace the winning diagonal in the title-screen animation.
const DEMO = [
  '.......',
  '.......',
  '....X..',
  '..oXo..',
  'xoXoxx.',
  'xXoxooo',
].join('');

export function MeteorDropArt() {
  return (
    <div className="meteor-drop-art" role="img" aria-label="Four coral stars connected diagonally">
      <span className="sprite sprite--pilot" />
      <div className="meteor-board">
        {Array.from(DEMO, (piece, index) => (
          <div
            key={index}
            className={`meteor-board__cell${piece === 'X' ? ' is-winning' : ''}`}
            data-marker={piece === 'o' ? 'rival' : 'player'}
          >
            {piece !== '.' && <span className="meteor-board__meteor" />}
          </div>
        ))}
      </div>
      <span className="sprite sprite--bot" />
    </div>
  );
}
