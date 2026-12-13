import test from 'node:test';
import assert from 'node:assert/strict';
import { UI_COPY, pickBi, t } from '../../src/i18n/translations.js';
import { PHASE_META, URGENCY_THEME } from '../../src/utils/urgencyTheme.js';
import { OFFLINE_VERIFIED_RESOURCES } from '../../src/data/fallbackResources.js';
import { VERIFIED_RESOURCES } from '../data/verifiedResources.js';
import { computeDispatchEstimates } from '../../src/utils/etaEstimator.js';

test('UI translations maintain full key parity between English and Hindi', () => {
  const enKeys = Object.keys(UI_COPY.en).sort();
  const hiKeys = Object.keys(UI_COPY.hi).sort();
  assert.deepEqual(hiKeys, enKeys);

  for (const key of enKeys) {
    assert.ok(UI_COPY.en[key] && UI_COPY.en[key].trim().length > 0, `Missing EN text for ${key}`);
    assert.ok(UI_COPY.hi[key] && UI_COPY.hi[key].trim().length > 0, `Missing HI text for ${key}`);
  }

  assert.equal(t('en', 'navDashboard'), 'Dashboard');
  assert.equal(t('hi', 'navDashboard'), 'डैशबोर्ड');
  assert.deepEqual(pickBi('both', 'Alert', 'चेतावनी'), { en: 'Alert', hi: 'चेतावनी' });
  assert.equal(pickBi('hi', 'Alert', 'चेतावनी'), 'चेतावनी');
});

test('Urgency theme tokens and phase metadata are complete', () => {
  for (const lvl of ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']) {
    assert.ok(URGENCY_THEME[lvl].bar);
    assert.ok(URGENCY_THEME[lvl].badge);
    assert.ok(URGENCY_THEME[lvl].border);
    assert.ok(URGENCY_THEME[lvl].soft);
  }
  for (const phase of ['immediate', 'short_term', 'coordination']) {
    assert.ok(PHASE_META[phase].label);
    assert.ok(PHASE_META[phase].label_hi);
    assert.ok(PHASE_META[phase].cls);
  }
});

test('Offline fallback resources strictly mirror verified official contacts', () => {
  const officialById = new Map(VERIFIED_RESOURCES.map((r) => [r.id, r]));
  assert.ok(OFFLINE_VERIFIED_RESOURCES.length >= 10);
  for (const item of OFFLINE_VERIFIED_RESOURCES) {
    const official = officialById.get(item.id);
    assert.ok(official, `Offline resource ${item.id} must exist in official VERIFIED_RESOURCES`);
    assert.equal(item.phone, official.phone);
    assert.equal(item.url, official.url);
  }
});

test('computeDispatchEstimates handles GPS coordinates and highway obstructions safely', () => {
  const eta = computeDispatchEstimates(
    {
      category: 'road_accident',
      urgency_level: 'CRITICAL',
      verified_facts: ['Highway crash near NH-44'],
    },
    'NH-44 Toll',
    { lat: '28.61390', lng: '77.20900' },
    null
  );
  assert.equal(eta.units.length, 3);
  assert.ok(eta.delayReasons.length >= 1);
  assert.ok(eta.units.every((u) => u.mapsUrl.includes('28.61390%2C77.20900')));
});
