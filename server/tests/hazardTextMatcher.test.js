const test = require('node:test');
const assert = require('node:assert/strict');
const { scoreHazardText } = require('../utils/hazardTextMatcher');
const HAZARD_SIGNS = require('../data/hazardSigns');

const flooding = HAZARD_SIGNS.Flooding;

test('returns no evidence for generic calm-sea language', () => {
  const result = scoreHazardText('The sea is calm and the water looks clear.', flooding);
  assert.equal(result.textScore, 0);
  assert.equal(result.evidenceScore, 0);
});

test('scores a descriptive hazard phrase', () => {
  const result = scoreHazardText('A coastal road submerged by seawater this morning.', flooding);
  assert.equal(result.textScore, 0.5);
  assert.deepEqual(result.matchedPhrases, ['coastal road submerged by seawater']);
});

test('suppresses an explicitly negated hazard phrase', () => {
  const result = scoreHazardText('There is no flooding here.', flooding);
  assert.equal(result.textScore, 0);
  assert.equal(result.evidenceScore, 0);
});


test('negation in one sentence does not suppress a later independent report', () => {
  const result = scoreHazardText('There is no flooding. Flooding is reported now.', flooding);
  assert.equal(result.evidenceScore, 1);
});

test('repeated mentions of the same keyword do not inflate the score', () => {
  const once = scoreHazardText('Flooding reported near the coast.', flooding);
  const repeated = scoreHazardText('Flooding, flooding, flooding near the coast.', flooding);
  assert.equal(repeated.evidenceScore, once.evidenceScore);
});

test('supporting keywords alone do not produce evidence', () => {
  const result = scoreHazardText('Water is rising near the coast.', flooding);
  assert.equal(result.textScore, 0);
});

test('distinct indicators can increase the score without exceeding one', () => {
  const result = scoreHazardText(
    'Flooding and waterlogging; drainage channels are overflowing.',
    flooding
  );
  assert.ok(result.evidenceScore > 1);
  assert.ok(result.textScore > 0);
  assert.ok(result.textScore <= 1);
});

test('matches whole keywords, not substrings inside unrelated words', () => {
  const result = scoreHazardText('The word unflooding appears in a document.', flooding);
  assert.equal(result.textScore, 0);
});

test('unknown hazard category data safely produces zero evidence', () => {
  assert.equal(scoreHazardText('flooding', null).textScore, 0);
});
