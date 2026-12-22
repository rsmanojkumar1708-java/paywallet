import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyAssistantIntent, getAssistantReply, matchModel, parsePriceLimit } from './assistantRules.js';

const models = [
  { id: 1, name: 'Aero One', slug: 'aero-one', rangeKm: 125, topSpeedKph: 80, batteryKwh: 3.2, price: 119900, availableCount: 3 },
  { id: 2, name: 'Pulse S', slug: 'pulse-s', rangeKm: 155, topSpeedKph: 95, batteryKwh: 4.1, price: 149900, availableCount: 0 },
];

test('matches known scooter names without an external model', () => {
  assert.equal(matchModel('Tell me about aero one', models)?.id, 1);
  assert.equal(classifyAssistantIntent('details for Pulse S', models).type, 'model');
});

test('uses catalog values for specifications and current stock', () => {
  const intent = classifyAssistantIntent('Aero One', models);
  const reply = getAssistantReply(intent, {
    models,
    branches: [{ id: 4, name: 'Volt House Kochi', city: 'Kochi' }],
    branchId: 4,
  });
  assert.match(reply.text, /125 km/);
  assert.match(reply.text, /3 currently available/);
  assert.match(reply.text, /Volt House Kochi in Kochi/);
});

test('states booking and payment limits explicitly', () => {
  assert.match(getAssistantReply(classifyAssistantIntent('Do I pay online?')).text, /no online payment/i);
  assert.match(getAssistantReply(classifyAssistantIntent('Can I place an order?')).text, /booking request/i);
});

test('does not invent details missing from showroom-approved data', () => {
  assert.match(getAssistantReply(classifyAssistantIntent('What is the warranty?')).text, /don’t have verified/i);
  const location = getAssistantReply(classifyAssistantIntent('Where is the showroom?'), {
    branches: [{ id: 4, name: 'Volt House Kochi', city: 'Kochi' }],
    branchId: 4,
  });
  assert.match(location.text, /Kochi/);
  assert.match(location.text, /does not have approved opening hours/i);
});

test('parses rupee and lakh limits for catalog matching', () => {
  assert.equal(parsePriceLimit('under ₹1.5L'), 150000);
  assert.equal(parsePriceLimit('below Rs 120000'), 120000);
  assert.equal(parsePriceLimit('show catalog'), null);
});
