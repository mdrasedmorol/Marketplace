import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPrice, toBnDigits } from '../format';
import { getDeliveryCharge } from '../locations';
import {
  detectScamSignals,
  expandSearchTerms,
  findProhibitedKeywords,
  maskProfanity,
} from '../safety';

test('formatPrice formats BDT in Bangla and English', () => {
  assert.equal(toBnDigits('12500'), '১২৫০০');
  assert.equal(formatPrice(12500, 'bn'), '৳ ১২,৫০০');
  assert.equal(formatPrice(12500, 'en'), '৳ 12,500');
});

test('getDeliveryCharge charges 70 in Dhaka and 130 outside Dhaka', () => {
  assert.equal(getDeliveryCharge('Dhaka'), 70);
  assert.equal(getDeliveryCharge('Chattogram'), 130);
});

test('expandSearchTerms resolves Bangla and English synonyms', () => {
  const terms = expandSearchTerms('মোবাইল');
  assert.ok(terms.includes('phone'));
  assert.ok(terms.includes('smartphone'));
  assert.ok(terms.includes('মোবাইল'));
});

test('safety checks detect prohibited keywords, scam signals, and mask profanity', () => {
  const flagged = findProhibitedKeywords('Selling antique gun and laptop');
  assert.ok(flagged.includes('gun'));

  const scam = detectScamSignals('Please send money first via bKash to bit.ly/pay');
  assert.equal(scam.hasWarning, true);
  assert.ok(scam.reasons.includes('off_platform_advance'));
  assert.ok(scam.reasons.includes('external_link'));

  assert.equal(maskProfanity('You are a scam'), 'You are a ***');
});
