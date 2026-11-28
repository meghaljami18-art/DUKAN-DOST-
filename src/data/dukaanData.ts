import type { CSSProperties } from 'react';
import type { Customer, LedgerTransaction } from '../types/ledger';

export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const NAV_LINKS = [
  { label: 'Voice Desk', href: '#dd-voice' },
  { label: 'Ledger', href: '#dd-ledger' },
  { label: 'The App', href: '#dd-app' },
  { label: 'FAQ', href: '#dd-faq' },
];

export const SEED_CUSTOMERS: Customer[] = [
  {
    id: 'cust-ramesh-kumar',
    name: 'Ramesh Kumar',
    nickname: 'Ramesh',
    tag: 'Lane 2 · Dairy',
    phone: '9848011223',
    balance: 850,
    updatedAt: '2026-11-28T07:30:00Z',
  },
  {
    id: 'cust-ramesh-auto',
    name: 'Ramesh Auto',
    nickname: 'Ramesh',
    tag: 'Main Road Stand',
    phone: '9848022334',
    balance: 300,
    updatedAt: '2026-11-28T06:45:00Z',
  },
  {
    id: 'cust-suresh',
    name: 'Suresh Reddy',
    nickname: 'Suresh',
    tag: 'Temple Street',
    phone: '9848033445',
    balance: 650,
    updatedAt: '2026-11-28T07:10:00Z',
  },
  {
    id: 'cust-lakshmi',
    name: 'Lakshmi Devi',
    nickname: 'Lakshmi',
    tag: 'Colony Block B',
    phone: '9848044556',
    balance: 1200,
    updatedAt: '2026-11-27T18:20:00Z',
  },
  {
    id: 'cust-kiran',
    name: 'Kiran Goud',
    nickname: 'Kiran',
    tag: 'School Road',
    phone: '9848055667',
    balance: 420,
    updatedAt: '2026-11-27T16:00:00Z',
  },
  {
    id: 'cust-padma',
    name: 'Padma Tailors',
    nickname: 'Padma',
    tag: 'Market Corner',
    phone: '9848066778',
    balance: 0,
    updatedAt: '2026-11-26T19:15:00Z',
  },
];

export const SEED_TRANSACTIONS: LedgerTransaction[] = [
  {
    id: 'tx-seed-1',
    customerId: 'cust-lakshmi',
    customerName: 'Lakshmi Devi',
    type: 'udhaar',
    amount: 700,
    note: 'Rice & Cooking Oil',
    source: 'voice',
    transcript: 'Lakshmi ki 700 rupees rice oil udhaar add cheyyi',
    timestamp: '2026-11-27T18:20:00Z',
    balanceAfter: 1200,
  },
  {
    id: 'tx-seed-2',
    customerId: 'cust-ramesh-kumar',
    customerName: 'Ramesh Kumar',
    type: 'udhaar',
    amount: 350,
    note: 'Milk & Curd Packets',
    source: 'voice',
    transcript: 'Ramesh Kumar ki 350 paalu udhaar rayi',
    timestamp: '2026-11-28T07:30:00Z',
    balanceAfter: 850,
  },
  {
    id: 'tx-seed-3',
    customerId: 'cust-suresh',
    customerName: 'Suresh Reddy',
    type: 'repayment',
    amount: 250,
    note: 'UPI Repayment',
    source: 'voice',
    transcript: 'Suresh 250 rupees ichadu',
    timestamp: '2026-11-28T07:10:00Z',
    balanceAfter: 650,
  },
  {
    id: 'tx-seed-4',
    customerId: 'cust-padma',
    customerName: 'Padma Tailors',
    type: 'repayment',
    amount: 480,
    note: 'Full Cash Settlement',
    source: 'manual',
    timestamp: '2026-11-26T19:15:00Z',
    balanceAfter: 0,
  },
];

export const VOICE_SAMPLES = [
  {
    id: 'sample-ramesh-add',
    label: 'Duplicate Name + Udhaar',
    lang: 'te-en' as const,
    text: 'Ramesh ki 500 rupees udhaar add cheyyi',
  },
  {
    id: 'sample-suresh-repay',
    label: 'Partial Repayment',
    lang: 'te-en' as const,
    text: 'Suresh 200 rupees ichadu',
  },
  {
    id: 'sample-lakshmi-bal',
    label: 'Private Balance Check',
    lang: 'te-en' as const,
    text: 'Lakshmi entha baaki undi?',
  },
  {
    id: 'sample-kiran-telugu',
    label: 'Telugu Script Entry',
    lang: 'te' as const,
    text: 'కిరణ్ కి 150 బియ్యం ఉధార్ రాయి',
  },
];

export const DEMO_DATASET_LABEL = 'Illustrative demo data';

export type PhoneScreenId = 'voice' | 'resolve' | 'confirm' | 'private';

export const PHONE_STEPS: { id: PhoneScreenId; kicker: string; title: string; body: string }[] = [
  {
    id: 'voice',
    kicker: '01 / DEMO · VOICE IN',
    title: 'Speak or type Telugu & Tenglish.',
    body: 'Illustrative demo flow: enter or speak phrases like "Ramesh ki 500 rupees udhaar add cheyyi" using browser speech input (when supported) or text.',
  },
  {
    id: 'resolve',
    kicker: '02 / DEMO · DISAMBIGUATE',
    title: 'Duplicate names? Ask first.',
    body: 'When multiple demo accounts share a first name, Dukaan Dost lists matching entries with their street tag so you choose before drafting.',
  },
  {
    id: 'confirm',
    kicker: '03 / DEMO · VERIFY',
    title: 'Edit and confirm before saving.',
    body: 'Every parsed entry opens an editable preview showing the previous due and projected balance. Queries, edits, and cancellations never write to the ledger.',
  },
  {
    id: 'private',
    kicker: '04 / DEMO · VISUAL OUT',
    title: 'Silent display with Privacy mode.',
    body: 'Balances stay on screen without spoken audio readback by default. Turn on Privacy mode to mask amounts, customer details, notes, and transcripts on screen.',
  },
];

export interface StickerItem {
  badge: string;
  body: string;
  step: string;
  detail: string;
  color: string;
  rotate: number;
  shape: 'card' | 'circle';
  pos: CSSProperties;
}

export const STICKERS: StickerItem[] = [
  {
    badge: 'BUILT-IN PARSER',
    body: 'Deterministic local rules parse Telugu script, mixed Tenglish, and English phrases right in the browser with no API key required.',
    step: 'Step 01 · Parse',
    detail: 'Illustrative workflow explanation',
    color: 'var(--paper)',
    rotate: -4,
    shape: 'card',
    pos: { left: '3%', top: '2%' },
  },
  {
    badge: 'DUPLICATE CHECK',
    body: 'If two accounts share a name like “Ramesh”, the desk stops and prompts you to pick the exact customer before creating a draft.',
    step: 'Step 02 · Disambiguate',
    detail: 'Never guesses silently',
    color: 'var(--lilac)',
    rotate: 3,
    shape: 'card',
    pos: { left: '37%', top: '12%' },
  },
  {
    badge: 'QUIET VISUAL OUT',
    body: 'Balances stay silent on screen with no spoken audio readback by default.',
    step: 'Step 03 · Display',
    detail: 'Privacy mode masks details',
    color: 'var(--mint)',
    rotate: 6,
    shape: 'circle',
    pos: { right: '3%', top: '4%' },
  },
  {
    badge: 'EXPLICIT CONFIRM',
    body: 'Preview the previous due, editable amount, and new balance first. Repayments exceeding the customer’s due are rejected.',
    step: 'Step 04 · Verify & Save',
    detail: 'Cancel leaves ledger unchanged',
    color: 'var(--pink)',
    rotate: -3,
    shape: 'card',
    pos: { left: '14%', top: '53%' },
  },
  {
    badge: 'LOCAL STORAGE',
    body: 'Demo and entered records persist in your browser’s localStorage. Reset Demo restores only the illustrative sample dataset.',
    step: 'Step 05 · Storage Scope',
    detail: 'No secrets needed to start',
    color: 'var(--tang)',
    rotate: 4,
    shape: 'card',
    pos: { right: '8%', top: '50%' },
  },
];

export const FAQS = [
  {
    q: 'How does "Voice In, Visual Out" work?',
    a: 'When your browser supports the Web Speech API (SpeechRecognition / webkitSpeechRecognition) and you grant mic permission, spoken commands are transcribed into text (which may depend on browser and network support); otherwise you can type or test example phrases. Transcripts are handled locally, and balances and phone numbers stay silent on screen by default.',
  },
  {
    q: 'How are commands parsed?',
    a: 'Dukaan Dost uses a built-in deterministic parser running locally in your browser. It parses common Telugu script, Tenglish, and English phrases with zero API keys or external AI service calls.',
  },
  {
    q: 'What happens when Privacy mode is turned on?',
    a: 'Privacy mode masks monetary amounts, customer names, phone numbers, lane tags, transaction notes, voice transcripts, and screen-reader labels on screen, and replaces status banners with generic messages. Screen masking does not encrypt browser localStorage or redact CSV files, so CSV export requires explicitly revealing data first.',
  },
  {
    q: 'Can a voice command or repayment save accidentally?',
    a: 'No. Parsing opens an editable confirmation draft showing the previous balance and projected balance. Balance queries, edits, and cancellations never write to the ledger, and repayments exceeding a customer’s current balance are blocked.',
  },
  {
    q: 'Is the preloaded customer list real?',
    a: 'No. All preloaded customers, phone numbers, street tags, balances, and sample transactions are illustrative demo data stored locally in your browser. Reset Demo only affects this local demo dataset after an explicit confirmation warning.',
  },
];

export function seeded(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}
