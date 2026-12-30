import '@fontsource-variable/space-grotesk';
import '@fontsource/jersey-10/latin-400.css';
import './main.css';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { Meteor } from 'meteor/meteor';
import { App } from '../imports/ui/App';

Meteor.startup(() => {
  if (Meteor.isTauri) document.documentElement.dataset.tauri = Meteor.tauriPlatform;
  createRoot(document.getElementById('game')).render(<App />);
});
