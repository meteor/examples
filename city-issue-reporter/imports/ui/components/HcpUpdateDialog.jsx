import React from 'react';
import { Sheet } from 'framework7-react';
import TouchButton from './TouchButton';
import useModalFocus from '../useModalFocus';

export default function HcpUpdateDialog({
  installing,
  opened,
  updateVersion,
  onDismiss,
  onInstall,
}) {
  useModalFocus(opened, '.hcp-sheet');

  return (
    <Sheet
      opened={Boolean(updateVersion) && opened}
      backdrop
      closeByBackdropClick
      closeOnEscape
      swipeToClose
      className="hcp-sheet"
      role="dialog"
      aria-modal={opened || undefined}
      aria-hidden={!opened}
      aria-labelledby="civic-hcp-dialog-title"
      onSheetClose={() => {
        if (opened) onDismiss();
      }}
    >
      <div className="sheet-swipe-handle" aria-hidden="true" />
      <div className="hcp-sheet-content" inert={!opened}>
        <div className="section-label">Update ready</div>
        <h2 id="civic-hcp-dialog-title">New app update available</h2>
        <p>
          Version {updateVersion} is ready to install. The app will refresh after the update is applied.
        </p>
        <div className="dialog-actions">
          <TouchButton
            className="button button-outline button-large"
            onPress={onDismiss}
            disabled={installing}
          >
            Not now
          </TouchButton>
          <TouchButton
            className="button button-fill button-large"
            onPress={onInstall}
            disabled={installing}
          >
            Install update
          </TouchButton>
        </div>
      </div>
    </Sheet>
  );
}
