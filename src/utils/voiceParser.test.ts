import test from 'node:test';
import assert from 'node:assert/strict';
import { findMatchingCustomers, parseVoiceCommand } from './voiceParser';
import type { Customer } from '../types/ledger';

const SAMPLE_CUSTOMERS: Customer[] = [
  { id: 'c1', name: 'Ramesh Kumar', tag: 'Lane 2 · Dairy', phone: '9848011122', balance: 850, updatedAt: '2026-11-28T08:00:00Z' },
  { id: 'c2', name: 'Ramesh Auto', tag: 'Main Road Stand', phone: '9848022233', balance: 300, updatedAt: '2026-11-28T08:00:00Z' },
  { id: 'c3', name: 'Suresh Reddy', tag: 'Temple Street', phone: '9848033344', balance: 650, updatedAt: '2026-11-28T08:00:00Z' },
  { id: 'c4', name: 'Lakshmi Devi', tag: 'Colony Block B', phone: '9848044455', balance: 1200, updatedAt: '2026-11-28T08:00:00Z' },
];

test('parses Tenglish add udhaar command', () => {
  const res = parseVoiceCommand('Ramesh ki 500 rupees udhaar add cheyyi');
  assert.equal(res.intent, 'ADD_UDHAAR');
  assert.equal(res.amount, 500);
  assert.equal(res.customerQuery, 'Ramesh');
  assert.equal(res.languageHint, 'te-en');
});

test('parses Tenglish repayment command', () => {
  const res = parseVoiceCommand('Suresh 200 rupees ichadu');
  assert.equal(res.intent, 'REPAYMENT');
  assert.equal(res.amount, 200);
  assert.equal(res.customerQuery, 'Suresh');
});

test('parses Tenglish balance inquiry command', () => {
  const res = parseVoiceCommand('Lakshmi entha baaki undi?');
  assert.equal(res.intent, 'CHECK_BALANCE');
  assert.equal(res.amount, null);
  assert.equal(res.customerQuery, 'Lakshmi');
});

test('parses Telugu script command and item note', () => {
  const res = parseVoiceCommand('సురేష్ కి 150 బియ్యం ఉధార్ రాయి');
  assert.equal(res.intent, 'ADD_UDHAAR');
  assert.equal(res.amount, 150);
  assert.equal(res.languageHint, 'te');
  assert.equal(res.note, 'బియ్యం');
});

test('parses Telugu word numbers like eydu vandalu', () => {
  const res = parseVoiceCommand('Kiran ki eydu vandalu udhaar rayi');
  assert.equal(res.intent, 'ADD_UDHAAR');
  assert.equal(res.amount, 500);
  assert.equal(res.customerQuery, 'Kiran');
});

test('detects ambiguous duplicate customer names', () => {
  const match = findMatchingCustomers('Ramesh', SAMPLE_CUSTOMERS);
  assert.equal(match.status, 'ambiguous');
  assert.equal(match.matches.length, 2);
});

test('matches unique customer cleanly', () => {
  const match = findMatchingCustomers('Lakshmi', SAMPLE_CUSTOMERS);
  assert.equal(match.status, 'unique');
  assert.equal(match.matches[0]?.id, 'c4');
});
