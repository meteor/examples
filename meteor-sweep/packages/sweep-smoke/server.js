import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';

// `meteor run --once` forwards the server's exit code and stops the native child.
function finish(error) {
  if (error) console.error('Desktop smoke failed:', error);
  else console.log('Desktop smoke passed: Tauri entered and restored fullscreen.');
  process.exit(error ? 1 : 0);
}

Meteor.methods({
  'sweepSmoke.result'(error) {
    check(error, Match.OneOf(null, String));
    finish(error);
  },
});

// A healthy Meteor backend does not guarantee that the window actually opened.
Meteor.startup(() => {
  Meteor.setTimeout(() => finish('No result from the Tauri window within 8 minutes.'), 480_000);
});
