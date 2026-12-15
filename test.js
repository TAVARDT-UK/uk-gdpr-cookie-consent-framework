const test = require('node:test');
const assert = require('node:assert/strict');
const { buildConsentPayload, applyDefaultConsent, saveConsent } = require('./src/tavardt-consent.js');

test('buildConsentPayload maps boolean flags to Consent Mode v2 strings', () => {
  assert.deepEqual(buildConsentPayload(false, false), {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  assert.deepEqual(buildConsentPayload(true, false), {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
});

test('applyDefaultConsent fires Consent Mode v2 default denied immediately when no prior consent exists', () => {
  const calls = [];
  const win = {
    dataLayer: [],
    gtag: (...args) => calls.push(args),
  };
  applyDefaultConsent(win, null);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], 'consent');
  assert.equal(calls[0][1], 'default');
  assert.equal(calls[0][2].ad_user_data, 'denied');
  assert.equal(calls[0][2].ad_personalization, 'denied');
  assert.equal(calls[0][2].wait_for_update, 500);
});

test('saveConsent persists choice and fires gtag consent update', () => {
  const store = {};
  const calls = [];
  const win = {
    localStorage: { setItem: (k, v) => { store[k] = v; } },
    dataLayer: [],
    gtag: (...args) => calls.push(args),
  };
  const doc = { getElementById: () => null };
  const record = saveConsent(win, doc, { storageKey: 'k1' }, true, true);
  assert.equal(record.analytics, true);
  assert.equal(record.marketing, true);
  assert.ok(store.k1);
  assert.equal(calls[0][1], 'update');
  assert.equal(calls[0][2].ad_storage, 'granted');
});
