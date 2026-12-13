import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeWithGemini } from '../services/geminiService.js';
import { OFFLINE_DEMO_REPORT } from '../data/sampleScenarios.js';
import {
  clearGeoCache,
  extractGpsFromText,
  findNearbyOsmFacilities,
  geocodeLocation,
  isValidCoordinatePair,
  resolveCrisisGeoContext,
} from '../services/geoService.js';

test('analyzeWithGemini validates output, deduplicates service keys, and cleans up Files API uploads', async () => {
  const deletedFiles = [];
  let calls = 0;

  const mockFactory = () => ({
    files: {
      upload: async () => ({ name: 'files/temp-photo-1', uri: 'https://generativelanguage.googleapis.com/v1beta/files/temp-photo-1', mimeType: 'image/jpeg' }),
      delete: async ({ name }) => {
        deletedFiles.push(name);
      },
    },
    models: {
      generateContent: async ({ model }) => {
        calls += 1;
        if (calls === 1) {
          const err = new Error('Model overloaded 503');
          err.status = 503;
          throw err;
        }
        const payload = {
          ...OFFLINE_DEMO_REPORT.analysis,
          recommended_service_keys: [
            '112_national_emergency',
            '112_national_emergency',
            'fake_unverified_number',
            '1077_district_disaster',
          ],
        };
        return { text: JSON.stringify(payload), model };
      },
    },
  });

  const bigBuffer = Buffer.alloc(9 * 1024 * 1024, 0xff);
  const result = await analyzeWithGemini({
    text: 'Flood water rising near school',
    locationHint: 'Patna',
    outputLanguage: 'both',
    files: [{ kind: 'image', mimetype: 'image/jpeg', buffer: bigBuffer }],
    apiKey: 'AIzaSyFakeKeyForUnitTest123456',
    clientFactory: mockFactory,
  });

  assert.equal(calls, 2);
  assert.ok(result.modelUsed);
  assert.deepEqual(result.analysis.recommended_service_keys, ['112_national_emergency', '1077_district_disaster']);
  assert.equal(result.analysis.action_steps[0].completed, false);
  assert.deepEqual(deletedFiles, ['files/temp-photo-1']);
});

test('analyzeWithGemini redacts API keys on non-retryable errors and handles malformed JSON', async () => {
  const secretKey = 'AIzaSySecretLeakTestKey987654';

  await assert.rejects(
    () =>
      analyzeWithGemini({
        text: 'Fire on 3rd floor',
        apiKey: secretKey,
        clientFactory: () => ({
          models: {
            generateContent: async () => {
              const err = new Error(`Invalid key ${secretKey} provided`);
              err.status = 400;
              throw err;
            },
          },
        }),
      }),
    (err) => {
      assert.equal(err.message.includes(secretKey), false);
      assert.match(err.message, /\[REDACTED\]/);
      return true;
    }
  );

  await assert.rejects(
    () =>
      analyzeWithGemini({
        text: 'Road accident',
        apiKey: secretKey,
        clientFactory: () => ({
          models: {
            generateContent: async () => ({ text: '{bad-json' }),
          },
        }),
      }),
    /malformed JSON/i
  );
});

test('geoService validates coordinates, skips vague clues, resolves mocked OSM, and caches results', async () => {
  clearGeoCache();
  assert.equal(isValidCoordinatePair(21.4, 77.3), true);
  assert.equal(isValidCoordinatePair(95, 77.3), false);
  assert.equal(isValidCoordinatePair(21.4, 185), false);
  assert.equal(extractGpsFromText('Bad GPS 95.12345, 77.12345'), null);

  const invalidOsm = await findNearbyOsmFacilities(99, 200);
  assert.equal(invalidOsm.status, 'invalid_coordinates');

  let fetchCalls = 0;
  const mockFetch = async (url) => {
    fetchCalls += 1;
    if (String(url).includes('nominatim.openstreetmap.org') && String(url).includes('bounded=1')) {
      return {
        ok: true,
        json: async () => [
          { place_id: 101, lat: '28.6320', lon: '77.2770', display_name: 'Metro Hospital, East Delhi' },
        ],
      };
    }
    if (String(url).includes('nominatim.openstreetmap.org')) {
      return {
        ok: true,
        json: async () => [
          { lat: '28.6304', lon: '77.2772', display_name: 'Laxmi Nagar, East Delhi, India' },
        ],
      };
    }
    if (String(url).includes('overpass-api.de')) {
      return {
        ok: true,
        json: async () => ({
          elements: [
            { type: 'node', id: 1, lat: 28.635, lon: 77.28, tags: { amenity: 'hospital', name: 'District Hospital' } },
            { type: 'node', id: 2, lat: 28.631, lon: 77.278, tags: { amenity: 'police', name: 'Laxmi Nagar PS' } },
          ],
        }),
      };
    }
    return { ok: false, json: async () => ({}) };
  };

  // Vague clue should return null without network calls
  const vague = await geocodeLocation('Near school', ['main road'], mockFetch);
  assert.equal(vague, null);
  assert.equal(fetchCalls, 0);

  const first = await resolveCrisisGeoContext('Laxmi Nagar, Delhi', [], mockFetch);
  assert.equal(first.status, 'resolved');
  assert.equal(first.facilities.length, 2);
  assert.ok(first.nearestByType.police);
  assert.ok(first.nearestByType.hospital);
  const callsAfterFirst = fetchCalls;

  // Second identical lookup should serve directly from TTL cache
  const second = await resolveCrisisGeoContext('Laxmi Nagar, Delhi', [], mockFetch);
  assert.equal(second.facilities.length, 2);
  assert.equal(fetchCalls, callsAfterFirst);
});
