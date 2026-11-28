import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mic,
  MicOff,
  Plus,
  Send,
  UserPlus,
  VolumeX,
} from 'lucide-react';
import { DEMO_DATASET_LABEL, EASE_OUT, VOICE_SAMPLES } from '../data/dukaanData';
import type {
  Customer,
  LedgerTransaction,
  ParsedVoiceCommand,
  PendingDraft,
  TransactionType,
} from '../types/ledger';
import { formatINR, validateCustomerInput } from '../utils/ledgerEngine';
import {
  formatMaskedINR,
  formatPrivacySafeBanner,
  getAccessibleBalanceLabel,
  getAccessibleCustomerSummary,
  isAnyPrivacyActive,
  isFullPrivacyMode,
  maskContactDetails,
  maskCustomerName,
  maskTransactionNote,
  maskTranscript,
  type PrivacySettings,
} from '../utils/privacyMask';
import { findMatchingCustomers, parseVoiceCommand } from '../utils/voiceParser';
import { RollingNumber, SectionKicker } from './ui';

type DeskStageState =
  | { kind: 'idle' }
  | { kind: 'ambiguous'; parsed: ParsedVoiceCommand; matches: Customer[] }
  | { kind: 'not_found'; parsed: ParsedVoiceCommand }
  | { kind: 'confirm'; draft: PendingDraft }
  | { kind: 'balance'; customer: Customer; rawText: string }
  | { kind: 'saved'; customerName: string; type: TransactionType; amount: number; newBalance: number };

export interface QuickDraftRequest {
  id: number;
  customerId: string;
  intent: 'ADD_UDHAAR' | 'REPAYMENT';
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

interface VoiceUdhaarDeskProps {
  customers: Customer[];
  transactions: LedgerTransaction[];
  totalReceivable: number;
  privacy: PrivacySettings;
  onTogglePrivacyMode: () => void;
  onToggleMaskAmounts: () => void;
  onToggleHideCustomerDetails: () => void;
  onConfirmTransaction: (input: {
    customerId: string;
    type: TransactionType;
    amount: number;
    note: string;
    source: 'voice' | 'manual';
    transcript?: string;
  }) => Customer;
  onCreateCustomer: (input: { name: string; tag: string; phone: string }) => Customer;
  quickDraftRequest: QuickDraftRequest | null;
}

const TRACKER_STEPS = [
  { label: 'Parsed', Icon: Mic },
  { label: 'Preview', Icon: CheckCircle2 },
  { label: 'Confirmed', Icon: Check },
];

export function VoiceUdhaarDesk({
  customers,
  transactions,
  totalReceivable,
  privacy,
  onTogglePrivacyMode,
  onToggleMaskAmounts,
  onToggleHideCustomerDetails,
  onConfirmTransaction,
  onCreateCustomer,
  quickDraftRequest,
}: VoiceUdhaarDeskProps) {
  const reduced = useReducedMotion();
  const [lang, setLang] = useState<'te-en' | 'te' | 'en'>('te-en');
  const [commandText, setCommandText] = useState('');
  const [listening, setListening] = useState(false);
  const [micNotice, setMicNotice] = useState<string | null>(null);

  const [stage, setStage] = useState<DeskStageState>({ kind: 'idle' });
  const [revealStageDetails, setRevealStageDetails] = useState(false);
  const [coinTick, setCoinTick] = useState(0);

  // Quick-create customer fields when spoken name is not found
  const [newCustName, setNewCustName] = useState('');
  const [newCustTag, setNewCustTag] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustError, setNewCustError] = useState<string | null>(null);

  // Editable confirmation draft fields
  const [draftAmount, setDraftAmount] = useState('500');
  const [draftNote, setDraftNote] = useState('');
  const [draftError, setDraftError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const fullPrivacy = isFullPrivacyMode(privacy);
  const anyPrivacy = isAnyPrivacyActive(privacy);
  const effectiveMaskAmounts = privacy.maskAmounts && !revealStageDetails;
  const effectiveHideDetails = privacy.hideCustomerDetails && !revealStageDetails;
  const effectivePrivacy: PrivacySettings = {
    maskAmounts: effectiveMaskAmounts,
    hideCustomerDetails: effectiveHideDetails,
  };


  // Re-hide per-stage peek whenever global privacy controls are toggled
  useEffect(() => {
    setRevealStageDetails(false);
  }, [privacy.maskAmounts, privacy.hideCustomerDetails]);

  const stepIndex = useMemo(() => {
    if (stage.kind === 'saved') return 2;
    if (stage.kind === 'confirm' || stage.kind === 'balance') return 1;
    return 0;
  }, [stage.kind]);

  // Handle quick action triggered from Ledger rows (preview only — never writes to ledger)
  useEffect(() => {
    if (!quickDraftRequest) return;
    const customer = customers.find((c) => c.id === quickDraftRequest.customerId);
    if (!customer) return;
    const defaultAmt =
      quickDraftRequest.intent === 'REPAYMENT' && customer.balance > 0
        ? Math.min(customer.balance, 200)
        : 200;
    const draft: PendingDraft = {
      id: `draft_${Date.now()}`,
      intent: quickDraftRequest.intent,
      rawText:
        quickDraftRequest.intent === 'ADD_UDHAAR'
          ? `${customer.name} ki ${defaultAmt} udhaar add cheyyi`
          : `${customer.name} ${defaultAmt} rupees ichadu`,
      customerQuery: customer.name,
      matchedCustomers: [customer],
      selectedCustomerId: customer.id,
      amount: defaultAmt,
      note: quickDraftRequest.intent === 'ADD_UDHAAR' ? 'Kirana Udhaar' : 'Cash / UPI Repayment',
      source: 'manual',
    };
    setDraftAmount(String(defaultAmt));
    setDraftNote(draft.note);
    setDraftError(null);
    setRevealStageDetails(false);
    setStage({ kind: 'confirm', draft });
  }, [quickDraftRequest, customers]);

  const openStageForCustomer = (customer: Customer, parsed: ParsedVoiceCommand) => {
    setRevealStageDetails(false);
    if (parsed.intent === 'CHECK_BALANCE') {
      setStage({ kind: 'balance', customer, rawText: parsed.rawText });
      return;
    }

    const intent: 'ADD_UDHAAR' | 'REPAYMENT' = parsed.intent === 'REPAYMENT' ? 'REPAYMENT' : 'ADD_UDHAAR';
    const amount = parsed.amount ?? (intent === 'REPAYMENT' && customer.balance > 0 ? customer.balance : 100);
    const note = parsed.note || (intent === 'REPAYMENT' ? 'Cash / UPI Repayment' : 'Kirana Udhaar');

    const draft: PendingDraft = {
      id: `draft_${Date.now()}`,
      intent,
      rawText: parsed.rawText,
      customerQuery: parsed.customerQuery || customer.name,
      matchedCustomers: [customer],
      selectedCustomerId: customer.id,
      amount,
      note,
      source: 'voice',
    };
    setDraftAmount(String(amount));
    setDraftNote(note);
    setDraftError(null);
    setStage({ kind: 'confirm', draft });
  };

  const applyParsedToStage = (parsed: ParsedVoiceCommand) => {
    setRevealStageDetails(false);
    setDraftError(null);
    setNewCustError(null);

    if (parsed.intent === 'UNKNOWN' && !parsed.customerQuery) {
      setMicNotice(
        anyPrivacy
          ? 'Enter or speak a customer name and amount to build a draft.'
          : 'Try saying or typing a customer name and amount, e.g. "Ramesh ki 500 udhaar add cheyyi".',
      );
      return;
    }

    const match = findMatchingCustomers(parsed.customerQuery, customers);

    if (match.status === 'ambiguous') {
      setStage({ kind: 'ambiguous', parsed, matches: match.matches });
      return;
    }

    if (match.status === 'not_found') {
      setNewCustName(parsed.customerQuery || '');
      setNewCustTag('');
      setNewCustPhone('');
      setStage({ kind: 'not_found', parsed });
      return;
    }

    const customer = match.matches[0];
    openStageForCustomer(customer, parsed);
  };

  const runParse = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      setMicNotice('Speak or type a Telugu, Tenglish, or English command first.');
      return;
    }

    setMicNotice(null);
    const parsed = parseVoiceCommand(trimmed);
    applyParsedToStage(parsed);
  };

  const toggleListening = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const sw = window as SpeechWindow;
    const SR = sw.SpeechRecognition || sw.webkitSpeechRecognition;
    if (!SR) {
      setMicNotice(
        'Browser speech recognition (Web Speech API) is unavailable in this browser. Type a command or click an example below.',
      );
      return;
    }

    setMicNotice(null);
    const recognition = new SR();
    recognition.lang = lang === 'te' ? 'te-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setCommandText(transcript);
        runParse(transcript);
      }
    };

    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed') {
        setMicNotice('Microphone permission was blocked. Allow mic access or type/tap an example phrase below.');
      } else {
        setMicNotice('Could not capture voice via browser speech recognition. Type or tap an example phrase below.');
      }
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setMicNotice('Could not start microphone in this browser context. Type a command or tap an example below.');
    }
  };

  const handleSampleClick = (sampleText: string, sampleLang: 'te-en' | 'te' | 'en') => {
    setLang(sampleLang);
    setCommandText(sampleText);
    runParse(sampleText);
  };

  const handleConfirmSave = () => {
    if (stage.kind !== 'confirm') return;
    const customer = customers.find((c) => c.id === stage.draft.selectedCustomerId);
    if (!customer) {
      setDraftError(
        formatPrivacySafeBanner('save_error', privacy, {
          errorMessage: 'Selected customer could not be found. Cancel and retry.',
        }),
      );
      return;
    }

    const numericAmount = Math.round(Number(draftAmount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setDraftError(
        formatPrivacySafeBanner('save_error', privacy, {
          errorMessage: 'Enter a valid amount greater than ₹0.',
        }),
      );
      return;
    }

    const txType: TransactionType = stage.draft.intent === 'REPAYMENT' ? 'repayment' : 'udhaar';
    if (txType === 'repayment' && numericAmount > customer.balance) {
      setDraftError(
        formatPrivacySafeBanner('save_error', privacy, {
          errorMessage: `Repayment of ${formatINR(numericAmount)} exceeds ${customer.name}'s current due of ${formatINR(customer.balance)}.`,
        }),
      );
      return;
    }

    try {
      const updated = onConfirmTransaction({
        customerId: customer.id,
        type: txType,
        amount: numericAmount,
        note: draftNote.trim() || (txType === 'repayment' ? 'Cash / UPI Repayment' : 'Kirana Udhaar'),
        source: stage.draft.source,
        transcript: stage.draft.rawText,
      });

      setCoinTick((t) => t + 1);
      setStage({
        kind: 'saved',
        customerName: updated.name,
        type: txType,
        amount: numericAmount,
        newBalance: updated.balance,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save ledger entry.';
      setDraftError(formatPrivacySafeBanner('save_error', privacy, { errorMessage: msg }));
    }
  };

  const handleCreateAndContinue = () => {
    if (stage.kind !== 'not_found') return;
    const check = validateCustomerInput(newCustName, newCustPhone);
    if (!check.valid) {
      setNewCustError(
        anyPrivacy
          ? 'Check the customer name and optional 10-digit phone number.'
          : check.error || 'Invalid customer details.',
      );
      return;
    }
    const created = onCreateCustomer({
      name: newCustName.trim(),
      tag: newCustTag.trim() || 'Walk-in Customer',
      phone: newCustPhone.trim(),
    });
    openStageForCustomer(created, stage.parsed);
  };

  const activeDraftCustomer =
    stage.kind === 'confirm' ? customers.find((c) => c.id === stage.draft.selectedCustomerId) ?? null : null;
  const activeDraftCustomerIndex = activeDraftCustomer
    ? Math.max(0, customers.findIndex((c) => c.id === activeDraftCustomer.id))
    : 0;

  const previewAmount = Math.max(0, Math.round(Number(draftAmount) || 0));
  const projectedBalance =
    activeDraftCustomer && stage.kind === 'confirm'
      ? stage.draft.intent === 'ADD_UDHAAR'
        ? activeDraftCustomer.balance + previewAmount
        : Math.max(0, activeDraftCustomer.balance - previewAmount)
      : 0;

  const balanceCustomer =
    stage.kind === 'balance' ? customers.find((c) => c.id === stage.customer.id) ?? stage.customer : null;
  const balanceCustomerIndex = balanceCustomer
    ? Math.max(0, customers.findIndex((c) => c.id === balanceCustomer.id))
    : 0;
  const balanceHistory = balanceCustomer
    ? transactions.filter((t) => t.customerId === balanceCustomer.id).slice(0, 3)
    : [];

  return (
    <section id="dd-voice" className="scroll-mt-24 bg-(--paper) px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
      <div className="mx-auto grid max-w-6xl items-start gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SectionKicker>Voice Desk</SectionKicker>
            <span className="rounded-full border-2 border-(--ink) bg-(--butter) px-3 py-1 text-xs font-extrabold">
              {DEMO_DATASET_LABEL} · Local browser storage
            </span>
          </div>
          <h2 className="kt-display mt-5 text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[0.9]">
            Speak Telugu.
            <br />
            Confirm every
            <br />
            rupee.
          </h2>
          <p className="mt-4 max-w-md text-lg leading-snug font-medium opacity-80">
            Voice In, Quiet Visual Out. Parse spoken or typed phrases, resolve duplicate names, and confirm the preview
            before updating your local khata.
          </p>

          {/* 3-step visual tracker */}
          <ol className="mt-7 flex items-center gap-3 sm:gap-5" aria-label="Voice entry workflow">
            {TRACKER_STEPS.map(({ label, Icon }, i) => {
              const reached = stepIndex >= i;
              return (
                <li key={label} className="flex items-center gap-2.5">
                  <motion.span
                    className="grid h-10 w-10 place-items-center rounded-[12px] border-2 border-(--ink)"
                    animate={{
                      backgroundColor: reached ? '#FFE15A' : '#FFFFFF',
                      scale: stepIndex === i ? 1.08 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.5} />
                  </motion.span>
                  <span className={`text-sm font-extrabold sm:text-base ${reached ? 'opacity-100' : 'opacity-45'}`}>
                    {label}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* Controls Card */}
          <div className="kt-sticker mt-7 rounded-[26px] bg-white p-5">
            {/* Language & Parser Mode row */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Voice language">
                {[
                  { id: 'te-en' as const, label: 'Telugu + English' },
                  { id: 'te' as const, label: 'తెలుగు' },
                  { id: 'en' as const, label: 'English' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLang(opt.id)}
                    className={`whitespace-nowrap rounded-full border-2 border-(--ink) px-3 py-1 text-xs font-extrabold transition-colors ${
                      lang === opt.id ? 'bg-(--ink) text-(--paper)' : 'bg-(--paper)'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <span className="rounded-full border-2 border-(--ink) bg-(--mint) px-3 py-1 text-xs font-extrabold">
                Deterministic parser
              </span>
            </div>

            {/* Parser Scope Disclosure */}
            <div className="mt-3 rounded-[14px] border border-(--ink)/25 bg-(--paper)/70 px-3 py-2 text-[11px] font-bold leading-snug opacity-85">
              <span>
                <strong>Built-in deterministic parser:</strong> Local rule matching in your browser with zero API keys
                or external AI calls.
              </span>
            </div>

            {/* Voice + Text Input */}
            <form
              className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center"
              onSubmit={(e) => {
                e.preventDefault();
                runParse(commandText);
              }}
            >
              <button
                type="button"
                onClick={toggleListening}
                aria-pressed={listening}
                aria-label={listening ? 'Stop browser speech capture' : 'Start browser speech capture'}
                className={`kt-btn inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-3 text-sm font-extrabold ${
                  listening ? 'bg-(--pink) text-(--ink)' : 'bg-(--butter) text-(--ink)'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
                {listening ? 'Listening...' : 'Speak'}
              </button>

              <div className="flex flex-1 gap-2">
                <label htmlFor="dd-voice-input" className="sr-only">
                  Voice or text command
                </label>
                <input
                  id="dd-voice-input"
                  type={anyPrivacy ? 'password' : 'text'}
                  value={commandText}
                  onChange={(e) => setCommandText(e.target.value)}
                  placeholder={
                    anyPrivacy
                      ? 'Input masked while privacy controls are active'
                      : 'e.g. "Ramesh ki 500 udhaar add cheyyi"'
                  }
                  className="min-w-0 flex-1 rounded-full border-2 border-(--ink) bg-(--paper) px-4 py-2.5 text-sm font-bold placeholder:font-medium placeholder:opacity-50"
                />
                <button
                  type="submit"
                  className="kt-btn inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-(--ink) px-4 py-2.5 text-sm font-extrabold text-(--paper)"
                >
                  <Send className="h-3.5 w-3.5" />
                  Parse
                </button>
              </div>
            </form>

            <p className="mt-2 text-[11px] font-bold opacity-65">
              Speak uses your browser&apos;s Web Speech API where supported (which may depend on browser/network support)
              and sends the transcript only to the local parser. Balances and phone numbers stay silent on screen.
            </p>

            {micNotice && (
              <p className="mt-3 rounded-[14px] border-2 border-(--ink) bg-(--butter)/60 px-3 py-2 text-xs font-bold">
                {micNotice}
              </p>
            )}

            {/* Quick Example Chips */}
            <div className="mt-4">
              <p className="text-[11px] font-extrabold tracking-[0.12em] uppercase opacity-65">
                Example commands (click to test parser)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {VOICE_SAMPLES.map((sample, idx) => (
                  <button
                    key={sample.id}
                    type="button"
                    aria-label={
                      anyPrivacy
                        ? `Example command #${idx + 1} (${sample.label}, text hidden while privacy masking is active)`
                        : `Test example: ${sample.text}`
                    }
                    onClick={() => handleSampleClick(sample.text, sample.lang)}
                    className="rounded-[14px] border-2 border-(--ink) bg-(--paper) px-3 py-1.5 text-left text-xs font-bold transition-colors hover:bg-(--butter)"
                  >
                    <span className="block text-[10px] font-extrabold uppercase opacity-60">
                      Example · {sample.label}
                    </span>
                    <span>
                      {anyPrivacy ? 'Sample text hidden in privacy mode' : `“${sample.text}”`}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Stage: Verification & Private Visual Out */}
        <div className="kt-sticker relative overflow-hidden rounded-[34px] bg-(--lilac-soft) p-5 sm:p-8">
          <div aria-hidden="true" className="kt-dots absolute inset-0 opacity-45" />

          {/* Top Bar inside Stage: Privacy Controls + Total Receivable Pill */}
          <div className="relative z-10 flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onTogglePrivacyMode}
                  aria-pressed={fullPrivacy}
                  className={`kt-sticker-sm inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-extrabold transition-colors ${
                    fullPrivacy ? 'bg-(--ink) text-(--mint)' : 'bg-(--paper) text-(--ink)'
                  }`}
                >
                  {fullPrivacy ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  {fullPrivacy ? 'Privacy mode: ON' : 'Privacy mode'}
                </button>

                <button
                  type="button"
                  onClick={onToggleMaskAmounts}
                  aria-pressed={privacy.maskAmounts}
                  className={`rounded-full border-2 border-(--ink) px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                    privacy.maskAmounts ? 'bg-(--butter) text-(--ink)' : 'bg-(--paper) text-(--ink)'
                  }`}
                >
                  {privacy.maskAmounts ? 'Amounts: Masked' : 'Mask amounts'}
                </button>

                <button
                  type="button"
                  onClick={onToggleHideCustomerDetails}
                  aria-pressed={privacy.hideCustomerDetails}
                  className={`rounded-full border-2 border-(--ink) px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                    privacy.hideCustomerDetails ? 'bg-(--butter) text-(--ink)' : 'bg-(--paper) text-(--ink)'
                  }`}
                >
                  {privacy.hideCustomerDetails ? 'Customer details: Hidden' : 'Hide customer details'}
                </button>
              </div>

              <p className="max-w-sm text-[11px] font-bold leading-snug opacity-75">
                Privacy mode hides amounts, names, phones, lanes, notes, transcripts, and screen-reader labels on screen.
                It does not encrypt browser storage or redact downloaded CSV exports.
              </p>
            </div>

            <div className="kt-sticker-sm relative rounded-[22px] bg-(--paper) px-4 py-3 text-right">
              <p className="flex items-center justify-end gap-1.5 text-[11px] font-extrabold tracking-[0.1em] uppercase opacity-65">
                <VolumeX className="h-3.5 w-3.5" />
                Total Udhaar Receivable
              </p>
              <p
                className="mt-1 text-2xl font-black tabular-nums sm:text-3xl"
                aria-label={getAccessibleBalanceLabel(totalReceivable, 'Total Udhaar Receivable', privacy.maskAmounts)}
              >
                {privacy.maskAmounts ? (
                  '₹ •••••'
                ) : (
                  <RollingNumber
                    value={formatINR(totalReceivable)}
                    ariaLabel={getAccessibleBalanceLabel(totalReceivable, 'Total Udhaar Receivable', false)}
                  />
                )}
              </p>

              <AnimatePresence>
                {coinTick > 0 && !reduced && (
                  <motion.span
                    key={coinTick}
                    className="pointer-events-none absolute -top-3 right-3 rounded-full border-2 border-(--ink) bg-(--mint) px-2 py-0.5 text-xs font-black"
                    initial={{ opacity: 0, y: 20, scale: 0.6 }}
                    animate={{ opacity: [0, 1, 1, 0], y: [20, -10, -24, -34], scale: [0.6, 1.05, 1, 0.9] }}
                    transition={{ duration: 1.4, ease: EASE_OUT }}
                  >
                    Saved
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Stage Interactive Body */}
          <div className="relative z-10 mt-6 min-h-[340px]">
            <AnimatePresence mode="wait">
              {stage.kind === 'idle' && (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="kt-sticker rounded-[26px] bg-(--paper) p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="rounded-full border-2 border-(--ink) bg-(--mint) px-3 py-1 text-xs font-black">
                      VOICE IN · QUIET VISUAL OUT
                    </span>
                    <span className="text-xs font-bold opacity-60">{DEMO_DATASET_LABEL}</span>
                  </div>
                  <h3 className="kt-display mt-4 text-2xl leading-tight sm:text-3xl">
                    Tap an example or speak into the mic.
                  </h3>
                  <p className="mt-2 text-sm font-medium opacity-75">
                    {anyPrivacy
                      ? 'Example commands and preview details are hidden while privacy masking is active. Parsing opens a confirmation preview without writing to the ledger.'
                      : 'Try the duplicate-name example “Ramesh ki 500 rupees udhaar add cheyyi” to see customer disambiguation and the confirmation preview before saving.'}
                  </p>

                  <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleSampleClick('Kiran ki 150 rice udhaar rayi', 'te-en')}
                      aria-label={
                        anyPrivacy
                          ? 'Test example udhaar entry (text hidden in privacy mode)'
                          : 'Test example: Kiran ki 150 rice udhaar rayi'
                      }
                      className="rounded-[18px] border-2 border-(--ink) bg-(--butter)/45 p-3.5 text-left transition-transform hover:-translate-y-0.5"
                    >
                      <span className="block text-xs font-extrabold uppercase opacity-65">Example · Add Udhaar</span>
                      <span className="mt-1 block text-sm font-bold">
                        {anyPrivacy ? 'Sample phrase hidden in privacy mode' : '“Kiran ki 150 rice udhaar rayi”'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSampleClick('Suresh 200 rupees ichadu', 'te-en')}
                      aria-label={
                        anyPrivacy
                          ? 'Test example repayment entry (text hidden in privacy mode)'
                          : 'Test example: Suresh 200 rupees ichadu'
                      }
                      className="rounded-[18px] border-2 border-(--ink) bg-(--mint-soft) p-3.5 text-left transition-transform hover:-translate-y-0.5"
                    >
                      <span className="block text-xs font-extrabold uppercase opacity-65">Example · Repayment</span>
                      <span className="mt-1 block text-sm font-bold">
                        {anyPrivacy ? 'Sample phrase hidden in privacy mode' : '“Suresh 200 rupees ichadu”'}
                      </span>
                    </button>
                  </div>
                </motion.div>
              )}

              {stage.kind === 'ambiguous' && (
                <motion.div
                  key="ambiguous"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="kt-sticker rounded-[26px] bg-(--butter) p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border-2 border-(--ink) bg-(--paper) px-3 py-1 text-xs font-black">
                      DUPLICATE NAME DETECTED
                    </span>
                    <div className="flex items-center gap-3">
                      {anyPrivacy && (
                        <button
                          type="button"
                          onClick={() => setRevealStageDetails((r) => !r)}
                          className="rounded-full border-2 border-(--ink) bg-(--paper) px-3 py-1 text-xs font-extrabold"
                        >
                          {revealStageDetails ? 'Hide details' : 'Reveal to choose'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setStage({ kind: 'idle' })}
                        className="text-xs font-extrabold underline underline-offset-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  <h3 className="kt-display mt-3 text-2xl sm:text-3xl">
                    {effectiveHideDetails
                      ? 'Multiple matching accounts'
                      : `Which “${stage.parsed.customerQuery}”?`}
                  </h3>
                  <p className="mt-1 text-sm font-bold opacity-80">
                    {maskTranscript(stage.parsed.rawText, effectivePrivacy)} — choose the exact customer before preparing
                    the preview:
                  </p>

                  <div className="mt-4 space-y-2.5">
                    {stage.matches.map((cust, idx) => (
                      <button
                        key={cust.id}
                        type="button"
                        aria-label={getAccessibleCustomerSummary(cust, idx, effectivePrivacy)}
                        onClick={() => openStageForCustomer(cust, stage.parsed)}
                        className="kt-sticker-sm flex w-full items-center justify-between gap-4 rounded-[18px] bg-(--paper) px-4 py-3 text-left transition-transform hover:-translate-y-0.5"
                      >
                        <div>
                          <p className="text-base font-black">
                            {maskCustomerName(cust.name, idx, effectiveHideDetails)}
                          </p>
                          <p className="text-xs font-bold opacity-65">
                            {maskContactDetails(cust.tag, cust.phone, effectiveHideDetails)}
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="text-[11px] font-extrabold uppercase opacity-60">Current Due</p>
                          <p className="text-base font-black">
                            {formatMaskedINR(cust.balance, effectiveMaskAmounts)}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setNewCustName(stage.parsed.customerQuery);
                      setNewCustTag('');
                      setNewCustPhone('');
                      setStage({ kind: 'not_found', parsed: stage.parsed });
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full border-2 border-(--ink) bg-(--paper) px-4 py-2 text-xs font-extrabold"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {effectiveHideDetails
                      ? 'Create new customer account'
                      : `Create new customer “${stage.parsed.customerQuery}”`}
                  </button>
                </motion.div>
              )}

              {stage.kind === 'not_found' && (
                <motion.div
                  key="not_found"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="kt-sticker rounded-[26px] bg-(--paper) p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border-2 border-(--ink) bg-(--pink) px-3 py-1 text-xs font-black">
                      NEW CUSTOMER
                    </span>
                    <div className="flex items-center gap-3">
                      {privacy.hideCustomerDetails && (
                        <button
                          type="button"
                          onClick={() => setRevealStageDetails((r) => !r)}
                          className="rounded-full border-2 border-(--ink) bg-white px-3 py-1 text-xs font-extrabold"
                        >
                          {revealStageDetails ? 'Hide fields' : 'Reveal fields'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setStage({ kind: 'idle' })}
                        className="text-xs font-extrabold underline underline-offset-2"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                  <h3 className="kt-display mt-3 text-2xl">Add to Khata first</h3>
                  <p className="mt-1 text-sm font-medium opacity-75">
                    {effectiveHideDetails
                      ? 'No matching account found in your ledger. Add customer details to continue to preview.'
                      : `No match found for “${stage.parsed.customerQuery || 'this customer'}” in your ledger. Save their details to continue.`}
                  </p>

                  <div className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="dd-quick-name" className="block text-xs font-extrabold uppercase opacity-70">
                        Customer Name
                      </label>
                      <input
                        id="dd-quick-name"
                        type={effectiveHideDetails ? 'password' : 'text'}
                        value={newCustName}
                        onChange={(e) => setNewCustName(e.target.value)}
                        className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="dd-quick-tag" className="block text-xs font-extrabold uppercase opacity-70">
                          Area / Shop Tag
                        </label>
                        <input
                          id="dd-quick-tag"
                          type={effectiveHideDetails ? 'password' : 'text'}
                          value={newCustTag}
                          onChange={(e) => setNewCustTag(e.target.value)}
                          placeholder={effectiveHideDetails ? 'Hidden' : 'e.g. Lane 3 · Tailor'}
                          className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                        />
                      </div>
                      <div>
                        <label htmlFor="dd-quick-phone" className="block text-xs font-extrabold uppercase opacity-70">
                          Phone (optional)
                        </label>
                        <input
                          id="dd-quick-phone"
                          type={effectiveHideDetails ? 'password' : 'tel'}
                          value={newCustPhone}
                          onChange={(e) => setNewCustPhone(e.target.value)}
                          placeholder={effectiveHideDetails ? 'Hidden' : '10-digit mobile'}
                          className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                        />
                      </div>
                    </div>

                    {newCustError && <p className="text-xs font-extrabold text-red-700">{newCustError}</p>}

                    <button
                      type="button"
                      onClick={handleCreateAndContinue}
                      className="kt-btn inline-flex items-center gap-2 rounded-full bg-(--ink) px-5 py-2.5 text-sm font-extrabold text-(--paper)"
                    >
                      <Plus className="h-4 w-4" />
                      Create &amp; Review Transaction
                    </button>
                  </div>
                </motion.div>
              )}

              {stage.kind === 'confirm' && activeDraftCustomer && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="kt-sticker rounded-[26px] bg-(--paper) p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border-2 border-(--ink) px-3 py-1 text-xs font-black ${
                        stage.draft.intent === 'ADD_UDHAAR' ? 'bg-(--butter)' : 'bg-(--mint)'
                      }`}
                    >
                      {stage.draft.intent === 'ADD_UDHAAR' ? '+ PREVIEW UDHAAR' : '- PREVIEW REPAYMENT'}
                    </span>

                    <div className="flex flex-wrap items-center gap-2">
                      {anyPrivacy && (
                        <button
                          type="button"
                          onClick={() => setRevealStageDetails((r) => !r)}
                          className="rounded-full border-2 border-(--ink) bg-white px-3 py-1 text-xs font-extrabold"
                        >
                          {revealStageDetails ? 'Hide details' : 'Reveal draft'}
                        </button>
                      )}
                      <div className="flex items-center gap-1 rounded-full border-2 border-(--ink) bg-white p-0.5 text-xs font-extrabold">
                        <button
                          type="button"
                          onClick={() => {
                            setDraftError(null);
                            setStage({
                              kind: 'confirm',
                              draft: { ...stage.draft, intent: 'ADD_UDHAAR' },
                            });
                          }}
                          className={`rounded-full px-2.5 py-1 ${
                            stage.draft.intent === 'ADD_UDHAAR' ? 'bg-(--ink) text-(--paper)' : 'opacity-65'
                          }`}
                        >
                          Udhaar
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraftError(null);
                            setStage({
                              kind: 'confirm',
                              draft: { ...stage.draft, intent: 'REPAYMENT' },
                            });
                          }}
                          className={`rounded-full px-2.5 py-1 ${
                            stage.draft.intent === 'REPAYMENT' ? 'bg-(--ink) text-(--paper)' : 'opacity-65'
                          }`}
                        >
                          Repayment
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase opacity-60">Customer</p>
                      <h3 className="kt-display text-2xl sm:text-3xl">
                        {maskCustomerName(activeDraftCustomer.name, activeDraftCustomerIndex, effectiveHideDetails)}
                      </h3>
                      <p className="text-xs font-bold opacity-65">
                        {maskContactDetails(activeDraftCustomer.tag, activeDraftCustomer.phone, effectiveHideDetails)}
                      </p>
                    </div>
                    <p className="rounded-[12px] border border-(--ink)/25 bg-white px-2.5 py-1 text-xs font-bold italic">
                      {maskTranscript(stage.draft.rawText, effectivePrivacy)}
                    </p>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="dd-draft-amount" className="block text-xs font-extrabold uppercase opacity-70">
                        Amount (₹) {effectiveMaskAmounts ? '(masked)' : ''}
                      </label>
                      <input
                        id="dd-draft-amount"
                        type={effectiveMaskAmounts ? 'password' : 'number'}
                        inputMode="numeric"
                        min={1}
                        value={draftAmount}
                        onChange={(e) => {
                          setDraftAmount(e.target.value);
                          setDraftError(null);
                        }}
                        className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-lg font-black tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="dd-draft-note" className="block text-xs font-extrabold uppercase opacity-70">
                        Items / Note {effectiveHideDetails ? '(hidden)' : ''}
                      </label>
                      <input
                        id="dd-draft-note"
                        type={effectiveHideDetails ? 'password' : 'text'}
                        value={draftNote}
                        onChange={(e) => setDraftNote(e.target.value)}
                        className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                      />
                    </div>
                  </div>

                  {/* Before -> After Balance Preview */}
                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-[18px] border-2 border-(--ink) bg-(--lilac)/40 p-3 text-center tabular-nums">
                    <div>
                      <p className="text-[11px] font-extrabold uppercase opacity-65">Previous</p>
                      <p
                        className="text-base font-black"
                        aria-label={getAccessibleBalanceLabel(
                          activeDraftCustomer.balance,
                          'Previous balance',
                          effectiveMaskAmounts,
                        )}
                      >
                        {formatMaskedINR(activeDraftCustomer.balance, effectiveMaskAmounts)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold uppercase opacity-65">Change</p>
                      <p
                        className="text-base font-black"
                        aria-label={getAccessibleBalanceLabel(previewAmount, 'Transaction change', effectiveMaskAmounts)}
                      >
                        {effectiveMaskAmounts
                          ? stage.draft.intent === 'ADD_UDHAAR'
                            ? '+₹ •••••'
                            : '-₹ •••••'
                          : `${stage.draft.intent === 'ADD_UDHAAR' ? '+' : '-'}${formatINR(previewAmount)}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-extrabold uppercase opacity-65">New Due</p>
                      <p
                        className="text-base font-black text-(--ink)"
                        aria-label={getAccessibleBalanceLabel(projectedBalance, 'Projected balance', effectiveMaskAmounts)}
                      >
                        {formatMaskedINR(projectedBalance, effectiveMaskAmounts)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] font-bold opacity-65">
                    Draft preview only — nothing is saved until you tap Confirm &amp; Save.
                  </p>

                  {draftError && (
                    <p role="alert" className="mt-2 rounded-[12px] border border-red-700 bg-red-50 px-3 py-2 text-xs font-extrabold text-red-800">
                      {draftError}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleConfirmSave}
                      className="kt-btn inline-flex items-center gap-2 rounded-full bg-(--ink) px-6 py-3 text-sm font-extrabold text-(--paper)"
                    >
                      <Check className="h-4 w-4" strokeWidth={3} />
                      Confirm &amp; Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftError(null);
                        setStage({ kind: 'idle' });
                      }}
                      className="kt-btn rounded-full bg-white px-5 py-3 text-sm font-extrabold"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.div>
              )}

              {stage.kind === 'balance' && balanceCustomer && (
                <motion.div
                  key="balance"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="kt-sticker rounded-[26px] bg-(--ink) p-6 text-(--paper)"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-(--mint) px-3 py-1 text-xs font-black text-(--ink)">
                      <VolumeX className="h-3.5 w-3.5" />
                      QUIET VISUAL OUT · READ-ONLY
                    </span>
                    <button
                      type="button"
                      onClick={() => setStage({ kind: 'idle' })}
                      className="text-xs font-extrabold text-(--paper)/75 underline underline-offset-2"
                    >
                      Close
                    </button>
                  </div>

                  <p className="mt-4 text-xs font-bold text-(--paper)/75">
                    {maskCustomerName(balanceCustomer.name, balanceCustomerIndex, effectiveHideDetails)} ·{' '}
                    {maskContactDetails(balanceCustomer.tag, balanceCustomer.phone, effectiveHideDetails)}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
                    <p
                      className="kt-display text-4xl leading-none text-(--mint) tabular-nums sm:text-5xl"
                      aria-label={getAccessibleBalanceLabel(
                        balanceCustomer.balance,
                        'Customer balance',
                        effectiveMaskAmounts,
                      )}
                    >
                      {formatMaskedINR(balanceCustomer.balance, effectiveMaskAmounts)}
                    </p>
                    {anyPrivacy && (
                      <button
                        type="button"
                        onClick={() => setRevealStageDetails((r) => !r)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-(--paper)/40 px-3 py-1.5 text-xs font-bold text-(--paper)"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {revealStageDetails ? 'Hide details' : 'Reveal statement'}
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-xs font-medium text-(--paper)/75">
                    Displayed silently on screen — balance queries never write to your ledger or speak amounts aloud.
                  </p>

                  {balanceHistory.length > 0 && (
                    <div className="mt-4 space-y-2 border-t border-(--paper)/15 pt-3">
                      <p className="text-[11px] font-extrabold tracking-[0.1em] uppercase text-(--paper)/60">
                        Recent activity
                      </p>
                      {balanceHistory.map((tx) => (
                        <div key={tx.id} className="flex items-center justify-between text-xs font-bold">
                          <span>
                            {tx.type === 'udhaar' ? '+ Udhaar' : '- Paid'} ·{' '}
                            {maskTransactionNote(tx.note, effectiveHideDetails)}
                          </span>
                          <span className="tabular-nums">{formatMaskedINR(tx.amount, effectiveMaskAmounts)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        openStageForCustomer(balanceCustomer, {
                          rawText: `${balanceCustomer.name} ki 200 udhaar add cheyyi`,
                          intent: 'ADD_UDHAAR',
                          customerQuery: balanceCustomer.name,
                          amount: 200,
                          note: 'Kirana Udhaar',
                          confidence: 1,
                          languageHint: lang,
                        })
                      }
                      className="rounded-full bg-(--tang) px-4 py-2 text-xs font-black text-(--ink)"
                    >
                      + Add Udhaar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openStageForCustomer(balanceCustomer, {
                          rawText: `${balanceCustomer.name} 200 ichadu`,
                          intent: 'REPAYMENT',
                          customerQuery: balanceCustomer.name,
                          amount: balanceCustomer.balance > 0 ? Math.min(balanceCustomer.balance, 200) : 200,
                          note: 'Cash / UPI Repayment',
                          confidence: 1,
                          languageHint: lang,
                        })
                      }
                      className="rounded-full bg-(--mint) px-4 py-2 text-xs font-black text-(--ink)"
                    >
                      - Record Repayment
                    </button>
                  </div>
                </motion.div>
              )}

              {stage.kind === 'saved' && (
                <motion.div
                  key="saved"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  className="kt-sticker rounded-[26px] bg-(--mint) p-6"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-(--ink) bg-(--paper) px-3 py-1 text-xs font-black">
                    <CheckCircle2 className="h-4 w-4" />
                    SAVED TO KHATA
                  </span>
                  <h3 className="kt-display mt-4 text-3xl leading-tight">
                    {anyPrivacy ? 'Entry saved!' : `${stage.customerName} updated!`}
                  </h3>
                  <p className="mt-2 text-base font-bold tabular-nums">
                    {formatPrivacySafeBanner('tx_saved', privacy, {
                      customerName: stage.customerName,
                      type: stage.type,
                      amount: stage.amount,
                      newBalance: stage.newBalance,
                    })}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCommandText('');
                        setStage({ kind: 'idle' });
                      }}
                      className="kt-btn rounded-full bg-(--ink) px-5 py-2.5 text-sm font-extrabold text-(--paper)"
                    >
                      Next Entry
                    </button>
                    <a
                      href="#dd-ledger"
                      className="kt-btn rounded-full bg-(--paper) px-5 py-2.5 text-sm font-extrabold"
                    >
                      View in Ledger
                    </a>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
