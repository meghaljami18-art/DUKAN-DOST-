import type { CommandIntent, Customer, ParsedVoiceCommand } from '../types/ledger';

const TELUGU_SCRIPT_RE = /[\u0C00-\u0C7F]/;

const NUMBER_WORDS: Record<string, number> = {
  oka: 1,
  okati: 1,
  rendu: 2,
  moodu: 3,
  nalugu: 4,
  aidu: 5,
  eydu: 5,
  aaru: 6,
  edu: 7,
  enimidi: 8,
  tommidi: 9,
  padi: 10,
  iravai: 20,
  muppai: 30,
  nalabhai: 40,
  yabhai: 50,
  hundred: 100,
  vanda: 100,
  vandalu: 100,
  thousand: 1000,
  veyyi: 1000,
  vela: 1000,
};

const REPAYMENT_KEYWORDS = [
  'ichadu',
  'ichindi',
  'iccharu',
  'icharu',
  'icchadu',
  'icchindi',
  'kattadu',
  'kattindi',
  'kattaru',
  'paid',
  'pay',
  'repay',
  'repayment',
  'jama',
  'returned',
  'settled',
  'settle',
  'clear',
  'vachindi',
  'ఇచ్చాడు',
  'ఇచ్చింది',
  'ఇచ్చారు',
  'కట్టాడు',
  'కట్టింది',
  'జమ',
  'తీర్చాడు',
];

const BALANCE_KEYWORDS = [
  'entha',
  'baaki undi',
  'baki undi',
  'balance',
  'owes',
  'owe',
  'check',
  'chupinchu',
  'cheppu',
  'khata',
  'status',
  'how much',
  'ఎంత',
  'బాకీ ఉంది',
  'బాకీ',
  'బ్యాలెన్స్',
  'చూపించు',
  'చెప్పు',
];

const ADD_KEYWORDS = [
  'udhaar',
  'udhar',
  'appu',
  'add cheyyi',
  'add cheyi',
  'cheyyi',
  'cheyi',
  'rayi',
  'rasuko',
  'veyyi',
  'veiyi',
  'add',
  'credit',
  'baaki',
  'baki',
  'kottu',
  'ఉధార్',
  'అప్పు',
  'రాయి',
  'రాసుకో',
  'వేయి',
  'చేయి',
  'యాడ్',
];

const ITEM_HINTS = [
  'rice',
  'biyyam',
  'milk',
  'paalu',
  'oil',
  'nune',
  'sugar',
  'panchadara',
  'dal',
  'pappu',
  'tea',
  'chai',
  'atta',
  'pindi',
  'biscuit',
  'soap',
  'groceries',
  'kirana',
  'ration',
  'samanlu',
  'బియ్యం',
  'పాలు',
  'నూనె',
  'పప్పు',
  'సరుకులు',
];

const STOP_WORDS = new Set([
  'ki',
  'ku',
  'ke',
  'ko',
  'lo',
  'nundi',
  'nunchi',
  'garu',
  'gaaru',
  'gariki',
  'gaariki',
  'rupees',
  'rupayalu',
  'rupayilu',
  'rs',
  'inr',
  'rupee',
  'add',
  'cheyyi',
  'cheyi',
  'chey',
  'rayi',
  'rasuko',
  'veyyi',
  'veiyi',
  'udhaar',
  'udhar',
  'appu',
  'baaki',
  'baki',
  'undi',
  'entha',
  'balance',
  'check',
  'chupinchu',
  'cheppu',
  'ichadu',
  'icchadu',
  'ichindi',
  'icchindi',
  'icharu',
  'iccharu',
  'kattadu',
  'kattindi',
  'paid',
  'pay',
  'repay',
  'jama',
  'for',
  'to',
  'from',
  'of',
  'in',
  'on',
  'account',
  'khata',
  'credit',
  'amount',
  'money',
  'please',
  'dost',
  'how',
  'much',
  'does',
  'owe',
  'owes',
  'give',
  'gave',
  'returned',
  'కి',
  'కు',
  'గారు',
  'గారికి',
  'రూపాయలు',
  'ఉధార్',
  'అప్పు',
  'బాకీ',
  'ఉంది',
  'ఎంత',
  'బ్యాలెన్స్',
  'చూపించు',
  'చెప్పు',
  'ఇచ్చాడు',
  'ఇచ్చింది',
  'ఇచ్చారు',
  'కట్టాడు',
  'జమ',
  'రాయి',
  'వేయి',
  'చేయి',
  'యాడ్',
  ...ITEM_HINTS,
]);

export function extractAmount(text: string): number | null {
  const normalized = text.replace(/,/g, '');
  const numericMatch = normalized.match(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)\s*(?:rupees|rupayalu|rs\.?|\/-)?/i);
  if (numericMatch) {
    const val = Number(numericMatch[1]);
    if (Number.isFinite(val) && val > 0) {
      return Math.round(val);
    }
  }

  // Try simple Telugu/English word numbers like "eydu vandalu" (500) or "veyyi" (1000)
  const tokens = normalized.toLowerCase().split(/\s+/);
  let total = 0;
  let current = 0;
  let found = false;

  for (const tok of tokens) {
    const num = NUMBER_WORDS[tok];
    if (num === undefined) continue;
    found = true;
    if (num === 100 || num === 1000) {
      current = (current === 0 ? 1 : current) * num;
      total += current;
      current = 0;
    } else {
      current += num;
    }
  }
  total += current;
  return found && total > 0 ? total : null;
}

export function detectIntent(lowerText: string): CommandIntent {
  // Check repayment before add because phrases like "baaki ichadu" mean repayment
  if (REPAYMENT_KEYWORDS.some((kw) => lowerText.includes(kw))) {
    return 'REPAYMENT';
  }
  if (BALANCE_KEYWORDS.some((kw) => lowerText.includes(kw))) {
    return 'CHECK_BALANCE';
  }
  if (ADD_KEYWORDS.some((kw) => lowerText.includes(kw))) {
    return 'ADD_UDHAAR';
  }
  // If there is an amount and a name without explicit keyword, treat as ADD_UDHAAR fallback
  if (extractAmount(lowerText) !== null) {
    return 'ADD_UDHAAR';
  }
  return 'UNKNOWN';
}

export function extractNote(lowerText: string, intent: CommandIntent): string {
  for (const item of ITEM_HINTS) {
    if (lowerText.includes(item)) {
      return item.charAt(0).toUpperCase() + item.slice(1);
    }
  }
  if (intent === 'REPAYMENT') return 'Cash / UPI Repayment';
  if (intent === 'ADD_UDHAAR') return 'Kirana Udhaar';
  return '';
}

export function extractCustomerQuery(rawText: string): string {
  // Remove amounts and punctuation
  const cleaned = rawText
    .replace(/[₹,.?!'"]/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\b/g, ' ')
    .trim();

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const candidateTokens: string[] = [];

  for (const rawTok of tokens) {
    // Handle attached Telugu suffix like "rameshki" or "రమేష్‌కి"
    let tok = rawTok;
    const lower = tok.toLowerCase();

    if (STOP_WORDS.has(lower) || NUMBER_WORDS[lower] !== undefined) {
      continue;
    }
    // Strip trailing "ki" / "ku" if attached to a longer name token
    if (lower.length > 4 && (lower.endsWith('ki') || lower.endsWith('ku'))) {
      tok = tok.slice(0, -2);
    }
    if (tok.endsWith('కి') || tok.endsWith('కు')) {
      tok = tok.slice(0, -2);
    }

    if (tok && !STOP_WORDS.has(tok.toLowerCase())) {
      candidateTokens.push(tok);
    }
  }

  return candidateTokens.slice(0, 3).join(' ').trim();
}

export function parseVoiceCommand(rawText: string): ParsedVoiceCommand {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();
  const hasTeluguScript = TELUGU_SCRIPT_RE.test(trimmed);
  const intent = detectIntent(lower);
  const amount = extractAmount(trimmed);
  const customerQuery = extractCustomerQuery(trimmed);
  const note = extractNote(lower, intent);

  const hasTenglish = /\b(ki|ku|cheyyi|cheyi|ichadu|ichindi|entha|baaki|baki|undi|rayi|veyyi|appu)\b/i.test(trimmed);
  const languageHint: ParsedVoiceCommand['languageHint'] = hasTeluguScript
    ? 'te'
    : hasTenglish
      ? 'te-en'
      : 'en';

  let confidence = 0.4;
  if (intent !== 'UNKNOWN') confidence += 0.3;
  if (customerQuery.length > 0) confidence += 0.2;
  if (intent === 'CHECK_BALANCE' || amount !== null) confidence += 0.1;

  return {
    rawText: trimmed,
    intent,
    customerQuery,
    amount,
    note,
    confidence: Math.min(0.99, Number(confidence.toFixed(2))),
    languageHint,
  };
}

export interface CustomerMatchResult {
  status: 'unique' | 'ambiguous' | 'not_found';
  matches: Customer[];
}

export function findMatchingCustomers(query: string, customers: Customer[]): CustomerMatchResult {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { status: 'not_found', matches: [] };
  }

  // Exact full-name or nickname match
  const exact = customers.filter(
    (c) => c.name.toLowerCase() === q || (c.nickname && c.nickname.toLowerCase() === q),
  );
  if (exact.length === 1) {
    return { status: 'unique', matches: exact };
  }
  if (exact.length > 1) {
    return { status: 'ambiguous', matches: exact };
  }

  // Word-level / prefix match (e.g., "Ramesh" matches "Ramesh Kumar" & "Ramesh Auto")
  const partial = customers.filter((c) => {
    const nameWords = c.name.toLowerCase().split(/\s+/);
    const nickWords = c.nickname ? c.nickname.toLowerCase().split(/\s+/) : [];
    return (
      c.name.toLowerCase().includes(q) ||
      nameWords.some((w) => w.startsWith(q)) ||
      nickWords.some((w) => w.startsWith(q))
    );
  });

  if (partial.length === 1) {
    return { status: 'unique', matches: partial };
  }
  if (partial.length > 1) {
    return { status: 'ambiguous', matches: partial };
  }
  return { status: 'not_found', matches: [] };
}
