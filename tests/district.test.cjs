'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const C = require('../src/core');
const S = { 'Hiring Staff Email Domain':'@District.Example.org', 'Attendance Office: High':'Office@district.example.org, spy@example.org, x@evil-district.example.org' };

test('district pages and attendance addresses follow the staff email domain setting', () => {
  const M = { settings:S };
  assert.equal(C.officeEastPage(S), 'https://wehs.district.example.org/our-school/attendance-office');
  assert.equal(C.payrollPage(S), 'https://www.district.example.org/departments/payroll');
  assert.equal(C.payrollLinks('<a href="/pay.pdf">Pay</a>', S)[0].url, 'https://www.district.example.org/pay.pdf');
  assert.deepEqual(C.officeAddresses(M, 'High'), ['office@district.example.org']);
  assert.deepEqual(C.officeAddressBad(M, 'High'), ['spy@example.org', 'x@evil-district.example.org']);
  assert.equal(C.officeAddressOk('office@district.example.org', 'High', M), true);
  assert.equal(C.officeAddressOk('other@district.example.org', 'High', M), false);
  assert.deepEqual(C.officeNamesFromPage('<p>Ada Example</p><p>Attendance Clerk</p><p>Bo Sample</p><p>Attendance Clerk</p>', S),
    ['ada.example@district.example.org', 'bo.sample@district.example.org']);
});

test('without the settings nothing is sent or fetched from a real district', () => {
  for (const s of [{}, { 'Hiring Staff Email Domain':'not a domain' }]) {
    assert.equal(C.districtDomain(s), 'example.invalid');
    assert.deepEqual(C.officeAddresses({ settings:s }, 'High'), []);
    assert.equal(C.rankOneSite(s), '');
  }
  assert.equal(C.rankOneSite({ 'Rank One Site':'https://sample.rankone.com/' }), 'https://sample.rankone.com');
});

test('an application form built with a district name in its question is still read', () => {
  const ctx = { Core:C };
  vm.runInNewContext(fs.readFileSync('gas/Hiring.gs', 'utf8'), ctx);
  const spec = C.hiringFormSpec({ staffDomain:'district.example.org' });
  const answer = (title, value) => ({ getItem:() => ({ getTitle:() => title }), getResponse:() => value });
  const read = ctx.hiringAnswers_({ getItemResponses:() => [
    answer('Reference 1 (Sample ISD teacher or staff): first and last name', 'Pat Example'),
    answer('Reference 1: work email (ends in @old.example.org)', 'pat@old.example.org'),
    answer('Reference 2: first and last name', 'Lee Example')] }, spec);
  assert.deepEqual({ ...read }, { 'Ref 1 Name':'Pat Example', 'Ref 1 Email':'pat@old.example.org', 'Ref 2 Name':'Lee Example', _other:'' });
});

test('update downloads point at the published repositories', () => {
  const ctx = { Core:C };
  vm.runInNewContext(fs.readFileSync('gas/EngineUpdates.gs', 'utf8'), ctx);
  assert.match(ctx.ENGUPD_URL_, /^https:\/\/github\.com\/[\w-]+\/PiRaiders-Broadcast-Engine\/releases\/latest\/download\/$/);
  const asked = [];
  ctx.UrlFetchApp = { fetch:(url, o) => { asked.push([url, o.headers.Authorization]); return 'ok'; } };
  assert.equal(ctx.curUpdApi_('/releases/latest', 'fake-key', false), 'ok');
  assert.deepEqual(asked, [['https://api.github.com/repos/' + C.COURIER_UPD.repo + '/releases/latest', 'Bearer fake-key']]);
});
