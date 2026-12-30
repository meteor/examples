import React, { useRef } from 'react';
import { Block, List, Page } from 'framework7-react';
import { REPORT_CATEGORIES } from '../../api/reports/schema';
import AccessibleListInput from '../components/AccessibleListInput';
import AppNavbar from '../components/AppNavbar';
import TouchButton from '../components/TouchButton';

export default function NewReportPage({
  form,
  location,
  message,
  photoStatus,
  readingPhoto,
  useFilePicker,
  submitting,
  onChange,
  onUseLocation,
  onAttachPhoto,
  onSubmit,
  onBack,
}) {
  const fileInput = useRef(null);
  return (
    <Page name="new-report">
      <AppNavbar
        title="New report"
        backLabel="Reports"
        onBack={onBack}
        actionLabel="Submit current report"
        actionText="Send"
        actionDisabled={submitting || readingPhoto}
        onAction={onSubmit}
      />
      <div className="page-width form-page-width">
        <Block className="page-intro">
          <div className="section-label">Field intake</div>
          <h1>Describe what needs attention</h1>
          <p>A clear title, location, and photo help the right crew act faster.</p>
          <div className="intake-steps" aria-label="Report steps">
            <span className="active"><strong>1</strong>Issue</span>
            <span><strong>2</strong>Evidence</span>
            <span><strong>3</strong>Send</span>
          </div>
        </Block>

        <Block className="form-surface">
          <div className="form-stack">
            <div className="form-section-heading">
              <span>1</span>
              <div><strong>Issue details</strong><small>What happened and what is affected</small></div>
            </div>
            <List strongIos outlineIos dividersIos className="intake-list">
              <AccessibleListInput
                accessibleLabel="Issue title"
                inputId="issue-title"
                label="Issue title"
                type="text"
                placeholder="Broken light by station"
                clearButton
                value={form.title}
                onInput={(event) => onChange({ title: event.target.value })}
                onChange={(event) => onChange({ title: event.target.value })}
              />
              <AccessibleListInput
                accessibleLabel="Category"
                inputId="issue-category"
                label="Category"
                type="select"
                value={form.category}
                onChange={(event) => onChange({ category: event.target.value })}
              >
                {REPORT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </AccessibleListInput>
              <AccessibleListInput
                accessibleLabel="Description"
                inputId="issue-description"
                label="Description"
                type="textarea"
                placeholder="Add landmarks, direction, or impact"
                resizable
                value={form.description}
                onInput={(event) => onChange({ description: event.target.value })}
                onChange={(event) => onChange({ description: event.target.value })}
              />
            </List>
          </div>
          <div className="form-stack">
            <div className="form-section-heading evidence-heading">
              <span>2</span>
              <div><strong>Field evidence</strong><small>Add context from where you are</small></div>
            </div>

            {(location || photoStatus || message) && (
              <div className="capture-statuses" role="status">
                {location && (
                  <div className="location-summary">
                    Location added · {location.latitude}, {location.longitude}
                  </div>
                )}
                {photoStatus && <div className="location-summary">{photoStatus}</div>}
                {message && <div className="toast-summary">{message}</div>}
              </div>
            )}

            {useFilePicker && (
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                aria-label="Report photo"
                hidden
                onChange={(event) => {
                  const [file] = event.target.files;
                  event.target.value = '';
                  if (file) onAttachPhoto(file);
                }}
              />
            )}
            <div className="capture-actions">
              <TouchButton
                className="button button-outline button-large"
                aria-label="Use current location"
                onPress={onUseLocation}
              >
                <span className="action-mark" aria-hidden="true">LOC</span>
                Use current location
              </TouchButton>
              <TouchButton
                className="button button-outline button-large"
                aria-label="Attach photo"
                disabled={readingPhoto || submitting}
                onPress={() => useFilePicker ? fileInput.current.click() : onAttachPhoto()}
              >
                <span className="action-mark" aria-hidden="true">CAM</span>
                Attach photo
              </TouchButton>
            </div>

            <div className="submit-summary">
              <span className="network-dot connected" />
              Ready to send securely when your report is complete
            </div>
            <TouchButton
              className="button button-fill button-large submit-report-button"
              aria-label="Submit report"
              disabled={submitting || readingPhoto}
              onPress={onSubmit}
            >
              {submitting ? 'Sending report...' : 'Submit report'}
            </TouchButton>
          </div>
        </Block>
      </div>
    </Page>
  );
}
