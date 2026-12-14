import React from 'react';
import { useDialogFocusTrap } from '../useDialogFocusTrap';

export function HowToPlay({ onDismiss }) {
  const { dialogRef, onDialogKeyDown } = useDialogFocusTrap({ opened: true, onDismiss });
  return (
    <div className="dialog-backdrop" onClick={onDismiss}>
      <section
        className="dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rules-title"
        ref={dialogRef}
        tabIndex={-1}
        onKeyDown={onDialogKeyDown}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="dialog-sheet__header">
          <h2 id="rules-title">How to play</h2>
        </header>
        <p className="dialog-sheet__detail">
          Take turns choosing a column. Each meteor falls into the lowest empty space.
          Tap a column or focus it and press Enter.
        </p>
        <p className="dialog-sheet__detail">
          Connect four of your meteors across, down or diagonally to win.
          A full board with no winner is a draw.
        </p>
        <p className="dialog-sheet__detail">
          For a live match, create a room and share its six-character code with a friend.
        </p>
        <button className="dialog-sheet__button dialog-sheet__button--primary" type="button" onClick={onDismiss}>
          Got it
        </button>
      </section>
    </div>
  );
}
