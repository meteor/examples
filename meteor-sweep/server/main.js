import { randomInt } from 'node:crypto';
import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import { DDPRateLimiter } from 'meteor/ddp-rate-limiter';
import { Rooms } from '../imports/api/rooms';
import { levels, newField, move } from '../imports/game/field.mjs';

// A room code is a shared invitation. Anyone with the code can play this round.
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const roomCode = Match.Where(value => typeof value === 'string' && /^[A-HJ-NP-Z2-9]{6}$/.test(value));
const expires = () => new Date(Date.now() + 24 * 60 * 60 * 1000);

Meteor.startup(async () => {
  await Rooms.createIndexAsync({ expiresAt: 1 }, { expireAfterSeconds: 0 });
});

Meteor.publish('sweep.room', function (code) {
  check(code, roomCode);
  return Rooms.find({ _id: code, expiresAt: { $gt: new Date() } }, {
    fields: { cells: 1, level: 1, status: 1, started: 1, finished: 1, scan: 1, revision: 1 },
  });
});

Meteor.methods({
  async 'sweep.create'(level) {
    check(level, Match.OneOf(...Object.keys(levels)));
    const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join('');
    await Rooms.insertAsync({ _id: code, ...newField(level), revision: 0, expiresAt: expires() });
    return code;
  },

  async 'sweep.move'(code, revision, action, index) {
    check(code, roomCode);
    check(revision, Match.Integer);
    check(action, Match.OneOf('reveal', 'flag', 'scan', 'restart'));
    check(index, Match.Integer);
    const field = await Rooms.findOneAsync({ _id: code, expiresAt: { $gt: new Date() } });
    if (!field) throw new Meteor.Error('missing-room', 'This room has expired.');
    if (index < 0 || index >= field.cells.length) throw new Meteor.Error('invalid-cell', 'Invalid tile.');
    if (field.revision !== revision) return false;
    const next = action === 'restart' ? newField(field.level) : move(field, action, index);
    if (next === field) return true;
    const { level, cells, rocks, status, scan, started, finished } = next;
    // Compare and swap so concurrent clicks cannot undo a teammate's move.
    const changed = await Rooms.updateAsync({ _id: code, revision }, {
      $set: { level, cells, rocks, status, scan, started, finished, expiresAt: expires() },
      $inc: { revision: 1 },
    });
    return changed === 1;
  },
});

for (const [type, name, limit] of [
  ['method', 'sweep.create', 5],
  ['method', 'sweep.move', 100],
  ['subscription', 'sweep.room', 15],
]) {
  DDPRateLimiter.addRule({ type, name, connectionId: () => true }, limit, 10_000);
}
