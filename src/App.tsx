import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Faq } from './components/Faq';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { KiteString } from './components/KiteString';
import { LedgerSection } from './components/LedgerSection';
import { Nav } from './components/Nav';
import { PhoneTour } from './components/PhoneTour';
import { PrivacyPot } from './components/PrivacyPot';
import { StickerWall } from './components/StickerWall';
import { VoiceUdhaarDesk, type QuickDraftRequest } from './components/VoiceUdhaarDesk';
import { SEED_CUSTOMERS, SEED_TRANSACTIONS } from './data/dukaanData';
import type { Customer, LedgerTransaction, TransactionType } from './types/ledger';
import { applyTransaction, computeSummary } from './utils/ledgerEngine';
import {
  DEFAULT_PRIVACY_SETTINGS,
  isFullPrivacyMode,
  type PrivacySettings,
} from './utils/privacyMask';

const STORAGE_KEY = 'dukaan_dost_ledger_v1';

interface StoredLedger {
  customers: Customer[];
  transactions: LedgerTransaction[];
  privacy?: PrivacySettings;
  privacyMask?: boolean;
}

function loadInitialLedger(): {
  customers: Customer[];
  transactions: LedgerTransaction[];
  privacy: PrivacySettings;
} {
  if (typeof window === 'undefined') {
    return {
      customers: SEED_CUSTOMERS,
      transactions: SEED_TRANSACTIONS,
      privacy: DEFAULT_PRIVACY_SETTINGS,
    };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        customers: SEED_CUSTOMERS,
        transactions: SEED_TRANSACTIONS,
        privacy: DEFAULT_PRIVACY_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredLedger>;
    if (Array.isArray(parsed.customers) && Array.isArray(parsed.transactions)) {
      const legacyMask = Boolean(parsed.privacyMask);
      const privacy: PrivacySettings = parsed.privacy
        ? {
            maskAmounts: Boolean(parsed.privacy.maskAmounts),
            hideCustomerDetails: Boolean(parsed.privacy.hideCustomerDetails),
          }
        : { maskAmounts: legacyMask, hideCustomerDetails: legacyMask };
      return {
        customers: parsed.customers,
        transactions: parsed.transactions,
        privacy,
      };
    }
  } catch {
    // Ignore malformed localStorage and fall back to seed data
  }
  return {
    customers: SEED_CUSTOMERS,
    transactions: SEED_TRANSACTIONS,
    privacy: DEFAULT_PRIVACY_SETTINGS,
  };
}

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const initial = useMemo(() => loadInitialLedger(), []);
  const [customers, setCustomers] = useState<Customer[]>(initial.customers);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>(initial.transactions);
  const [privacy, setPrivacy] = useState<PrivacySettings>(initial.privacy);
  const [quickDraftRequest, setQuickDraftRequest] = useState<QuickDraftRequest | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ customers, transactions, privacy }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customers, transactions, privacy]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      window.setTimeout(() => {
        document.getElementById('dd-voice')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  }, []);

  const summary = useMemo(() => computeSummary(customers, transactions), [customers, transactions]);

  const handleTogglePrivacyMode = useCallback(() => {
    setPrivacy((prev) => {
      const next = !isFullPrivacyMode(prev);
      return { maskAmounts: next, hideCustomerDetails: next };
    });
  }, []);

  const handleToggleMaskAmounts = useCallback(() => {
    setPrivacy((prev) => ({ ...prev, maskAmounts: !prev.maskAmounts }));
  }, []);

  const handleToggleHideCustomerDetails = useCallback(() => {
    setPrivacy((prev) => ({ ...prev, hideCustomerDetails: !prev.hideCustomerDetails }));
  }, []);

  const handleConfirmTransaction = useCallback(
    (input: {
      customerId: string;
      type: TransactionType;
      amount: number;
      note: string;
      source: 'voice' | 'manual';
      transcript?: string;
    }): Customer => {
      const result = applyTransaction(customers, transactions, input);
      setCustomers(result.customers);
      setTransactions(result.transactions);
      return result.updatedCustomer;
    },
    [customers, transactions],
  );

  const handleCreateCustomer = useCallback(
    (input: { name: string; tag: string; phone: string; openingBalance?: number }): Customer => {
      const now = new Date().toISOString();
      const firstWord = input.name.trim().split(/\s+/)[0] || '';
      const opening = Math.max(0, Math.round(input.openingBalance ?? 0));
      const newCustomer: Customer = {
        id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: input.name.trim(),
        nickname: firstWord,
        tag: input.tag.trim() || 'Local Customer',
        phone: input.phone.trim(),
        balance: opening,
        updatedAt: now,
      };
      setCustomers((prev) => [newCustomer, ...prev]);

      if (opening > 0) {
        const openingTx: LedgerTransaction = {
          id: `tx_${Date.now()}_open`,
          customerId: newCustomer.id,
          customerName: newCustomer.name,
          type: 'udhaar',
          amount: opening,
          note: 'Opening Balance',
          source: 'manual',
          timestamp: now,
          balanceAfter: opening,
        };
        setTransactions((prev) => [openingTx, ...prev]);
      }

      return newCustomer;
    },
    [],
  );

  const handleResetDemo = useCallback(() => {
    setCustomers(SEED_CUSTOMERS);
    setTransactions(SEED_TRANSACTIONS);
    setPrivacy(DEFAULT_PRIVACY_SETTINGS);
  }, []);

  const handleQuickAction = useCallback((req: Omit<QuickDraftRequest, 'id'>) => {
    setQuickDraftRequest({ ...req, id: Date.now() });
    document.getElementById('dd-voice')?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} className="kt-root relative overflow-x-clip">
        <KiteString rootRef={rootRef} />
        <Nav />
        <main>
          <Hero />
          <VoiceUdhaarDesk
            customers={customers}
            transactions={transactions}
            totalReceivable={summary.totalReceivable}
            privacy={privacy}
            onTogglePrivacyMode={handleTogglePrivacyMode}
            onToggleMaskAmounts={handleToggleMaskAmounts}
            onToggleHideCustomerDetails={handleToggleHideCustomerDetails}
            onConfirmTransaction={handleConfirmTransaction}
            onCreateCustomer={handleCreateCustomer}
            quickDraftRequest={quickDraftRequest}
          />
          <LedgerSection
            customers={customers}
            transactions={transactions}
            privacy={privacy}
            onTogglePrivacyMode={handleTogglePrivacyMode}
            onToggleMaskAmounts={handleToggleMaskAmounts}
            onToggleHideCustomerDetails={handleToggleHideCustomerDetails}
            onCreateCustomer={handleCreateCustomer}
            onResetDemo={handleResetDemo}
            onQuickAction={handleQuickAction}
          />
          <PrivacyPot />
          <PhoneTour />
          <StickerWall />
          <Faq />
        </main>
        <Footer />
      </div>
    </MotionConfig>
  );
}
