'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../src/core');

// Only an event is needed. This can run directly without a build or roster.
for (const conflict of [false, true]) {
  test(conflict ? 'a conflicting venue change is reported' : 'an independent note survives a venue edit', () => {
    const before = {'Event Key': 'EV1', Venue: 'Studio'};
    const db = {Events: [{...before, Notes: 'Keep this', Venue: conflict ? 'Other room' : 'Studio'}]};
    const after = {...before, Venue: 'Hall'};
    const result = Core.applyChanges(db, [{table:'Events',key:'EV1',before,after}],
      {year:'2026-2027',now:'2026-07-01T12:00'});
    assert.equal(result.conflicts.length, conflict ? 1 : 0);
    assert.equal(result.db.Events[0].Notes, 'Keep this');
    assert.equal(result.db.Events[0].Venue, conflict ? 'Other room' : 'Hall');
  });
}
