import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  Plus,
  RotateCcw,
  Search,
  UserPlus,
} from 'lucide-react';
import { DEMO_DATASET_LABEL } from '../data/dukaanData';
import type { Customer, LedgerTransaction } from '../types/ledger';
import { computeSummary, exportLedgerCsv, formatINR, validateCustomerInput } from '../utils/ledgerEngine';
import {
  canExportLedger,
  formatMaskedINR,
  formatPrivacySafeBanner,
  getAccessibleBalanceLabel,
  getAccessibleCustomerSummary,
  isAnyPrivacyActive,
  isFullPrivacyMode,
  maskContactDetails,
  maskCustomerInitial,
  maskCustomerName,
  maskTransactionNote,
  maskTranscript,
  type PrivacySettings,
} from '../utils/privacyMask';
import { Reveal, RollingNumber, SectionKicker } from './ui';
import type { QuickDraftRequest } from './VoiceUdhaarDesk';

interface LedgerSectionProps {
  customers: Customer[];
  transactions: LedgerTransaction[];
  privacy: PrivacySettings;
  onTogglePrivacyMode: () => void;
  onToggleMaskAmounts: () => void;
  onToggleHideCustomerDetails: () => void;
  onCreateCustomer: (input: { name: string; tag: string; phone: string; openingBalance?: number }) => Customer;
  onResetDemo: () => void;
  onQuickAction: (req: Omit<QuickDraftRequest, 'id'>) => void;
}

export function LedgerSection({
  customers,
  transactions,
  privacy,
  onTogglePrivacyMode,
  onToggleMaskAmounts,
  onToggleHideCustomerDetails,
  onCreateCustomer,
  onResetDemo,
  onQuickAction,
}: LedgerSectionProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'due' | 'settled'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const [exportGateOpen, setExportGateOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [custName, setCustName] = useState('');
  const [custTag, setCustTag] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custOpening, setCustOpening] = useState('0');
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const fullPrivacy = isFullPrivacyMode(privacy);
  const anyPrivacy = isAnyPrivacyActive(privacy);
  const summary = useMemo(() => computeSummary(customers, transactions), [customers, transactions]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === 'due' && c.balance <= 0) return false;
      if (filter === 'settled' && c.balance > 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      );
    });
  }, [customers, filter, search]);

  const showTimedBanner = (msg: string) => {
    setBannerMessage(msg);
    window.setTimeout(() => setBannerMessage(null), 3500);
  };

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCustomerInput(custName, custPhone);
    if (!check.valid) {
      setFormError(
        anyPrivacy
          ? 'Check the customer name and optional 10-digit phone number.'
          : check.error || 'Please check customer details.',
      );
      return;
    }
    const opening = Math.max(0, Math.round(Number(custOpening) || 0));
    const created = onCreateCustomer({
      name: custName.trim(),
      tag: custTag.trim() || 'Local Customer',
      phone: custPhone.trim(),
      openingBalance: opening,
    });
    setCustName('');
    setCustTag('');
    setCustPhone('');
    setCustOpening('0');
    setFormError(null);
    setShowAddForm(false);
    showTimedBanner(
      formatPrivacySafeBanner('customer_added', privacy, { customerName: created.name }),
    );
  };

  const triggerCsvDownload = () => {
    const csv = exportLedgerCsv(customers);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'dukaan-dost-khata-demo.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportClick = () => {
    const gate = canExportLedger(privacy);
    if (!gate.allowed) {
      setExportGateOpen(true);
      return;
    }
    setExportGateOpen(false);
    triggerCsvDownload();
    showTimedBanner('Exported unmasked CSV from local browser khata.');
  };

  const handleRevealAndExport = () => {
    if (privacy.maskAmounts) onToggleMaskAmounts();
    if (privacy.hideCustomerDetails) onToggleHideCustomerDetails();
    setExportGateOpen(false);
    triggerCsvDownload();
    showTimedBanner('Details revealed on screen and CSV exported.');
  };

  const handleConfirmResetDemo = () => {
    onResetDemo();
    setExpandedId(null);
    setSearch('');
    setResetConfirmOpen(false);
    showTimedBanner(formatPrivacySafeBanner('demo_reset', privacy));
  };

  const exportGate = canExportLedger(privacy);

  return (
    <section id="dd-ledger" className="relative scroll-mt-24 bg-(--paper) px-5 pt-16 pb-24 sm:px-8 sm:pb-32 lg:px-12">
      <div className="mx-auto max-w-6xl">
        <Reveal className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <SectionKicker>Customer Khata</SectionKicker>
              <span className="rounded-full border-2 border-(--ink) bg-(--butter) px-3 py-1 text-xs font-extrabold">
                {DEMO_DATASET_LABEL} · Local browser storage
              </span>
            </div>
            <h2 className="kt-display mt-4 text-[clamp(2.4rem,5.4vw,4.3rem)] leading-[0.9]">
              Every customer,
              <br />
              crystal clear.
            </h2>
          </div>

          <div className="flex flex-col items-start gap-2.5 sm:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTogglePrivacyMode}
                aria-pressed={fullPrivacy}
                className={`kt-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-extrabold ${
                  fullPrivacy ? 'bg-(--ink) text-(--mint)' : 'bg-white text-(--ink)'
                }`}
              >
                {fullPrivacy ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {fullPrivacy ? 'Privacy mode: ON' : 'Privacy mode'}
              </button>

              <button
                type="button"
                onClick={onToggleMaskAmounts}
                aria-pressed={privacy.maskAmounts}
                className={`kt-btn whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-extrabold ${
                  privacy.maskAmounts ? 'bg-(--butter) text-(--ink)' : 'bg-white text-(--ink)'
                }`}
              >
                {privacy.maskAmounts ? 'Amounts: Masked' : 'Mask amounts'}
              </button>

              <button
                type="button"
                onClick={onToggleHideCustomerDetails}
                aria-pressed={privacy.hideCustomerDetails}
                className={`kt-btn whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-extrabold ${
                  privacy.hideCustomerDetails ? 'bg-(--butter) text-(--ink)' : 'bg-white text-(--ink)'
                }`}
              >
                {privacy.hideCustomerDetails ? 'Details: Hidden' : 'Hide customer details'}
              </button>

              <button
                type="button"
                onClick={handleExportClick}
                className="kt-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-sm font-extrabold"
              >
                <Download className="h-4 w-4" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={() => setResetConfirmOpen((open) => !open)}
                aria-expanded={resetConfirmOpen}
                className="kt-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-sm font-extrabold"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo
              </button>
            </div>
            <p className="max-w-xl text-[11px] font-bold opacity-70 sm:text-right">
              Privacy mode hides amounts, names, phones, lanes, notes, transcripts, and screen-reader labels on screen.
              Screen masking does not encrypt browser storage or remove data from already-downloaded CSV files.
            </p>
          </div>
        </Reveal>

        {/* Export CSV Reveal Gate */}
        {exportGateOpen && !exportGate.allowed && (
          <div
            role="alertdialog"
            aria-label="Reveal data before exporting CSV"
            className="kt-sticker mt-6 rounded-[24px] bg-(--butter) p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <p className="flex items-center gap-2 text-sm font-black">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Explicit reveal required before exporting CSV
                </p>
                <p className="mt-1 text-xs font-bold opacity-85">{exportGate.reason}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRevealAndExport}
                  className="kt-btn rounded-full bg-(--ink) px-4 py-2 text-xs font-extrabold text-(--paper)"
                >
                  Reveal &amp; Export CSV
                </button>
                <button
                  type="button"
                  onClick={() => setExportGateOpen(false)}
                  className="kt-btn rounded-full bg-white px-4 py-2 text-xs font-extrabold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Reset Demo Dataset Confirmation Warning */}
        {resetConfirmOpen && (
          <div
            role="alertdialog"
            aria-label="Confirm resetting illustrative demo dataset"
            className="kt-sticker mt-6 rounded-[24px] bg-(--pink)/55 p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <p className="flex items-center gap-2 text-sm font-black">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Reset illustrative demo dataset only?
                </p>
                <p className="mt-1 text-xs font-bold opacity-85">
                  This clears entries added during this browser session and restores the initial illustrative demo accounts
                  and transactions in localStorage.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleConfirmResetDemo}
                  className="kt-btn rounded-full bg-(--ink) px-4 py-2 text-xs font-extrabold text-(--paper)"
                >
                  Confirm Reset Demo
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(false)}
                  className="kt-btn rounded-full bg-white px-4 py-2 text-xs font-extrabold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Summary KPI Strip */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Total Receivable',
              value: formatMaskedINR(summary.totalReceivable, privacy.maskAmounts),
              ariaLabel: getAccessibleBalanceLabel(summary.totalReceivable, 'Total Receivable', privacy.maskAmounts),
              bg: 'bg-(--butter)',
              rolling: !privacy.maskAmounts,
            },
            {
              label: 'Customers with Due',
              value: String(summary.customersWithDue),
              ariaLabel: `Customers with Due: ${summary.customersWithDue}`,
              bg: 'bg-(--lilac-soft)',
              rolling: false,
            },
            {
              label: 'Total Collected',
              value: formatMaskedINR(summary.collectedTotal, privacy.maskAmounts),
              ariaLabel: getAccessibleBalanceLabel(summary.collectedTotal, 'Total Collected', privacy.maskAmounts),
              bg: 'bg-(--mint-soft)',
              rolling: !privacy.maskAmounts,
            },
            {
              label: 'Settled Accounts',
              value: String(summary.settledCustomers),
              ariaLabel: `Settled Accounts: ${summary.settledCustomers}`,
              bg: 'bg-white',
              rolling: false,
            },
          ].map((kpi) => (
            <div key={kpi.label} className={`kt-sticker-sm rounded-[22px] ${kpi.bg} px-5 py-4`}>
              <p className="text-xs font-extrabold tracking-[0.1em] uppercase opacity-65">{kpi.label}</p>
              <p className="mt-1.5 text-3xl font-black tabular-nums" aria-label={kpi.ariaLabel}>
                {kpi.rolling ? <RollingNumber value={kpi.value} ariaLabel={kpi.ariaLabel} /> : kpi.value}
              </p>
            </div>
          ))}
        </div>

        {bannerMessage && (
          <div
            role="status"
            className="kt-sticker-sm mt-5 inline-flex items-center gap-2 rounded-full bg-(--mint) px-4 py-2 text-sm font-extrabold"
          >
            {bannerMessage}
          </div>
        )}

        {/* Filter & Search Toolbar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="relative min-w-[240px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 opacity-60" />
            <label htmlFor="dd-ledger-search" className="sr-only">
              Search customers
            </label>
            <input
              id="dd-ledger-search"
              type={privacy.hideCustomerDetails ? 'password' : 'search'}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                privacy.hideCustomerDetails
                  ? 'Search masked while customer details hidden'
                  : 'Search name, lane, or phone...'
              }
              className="kt-sticker-sm w-full rounded-full bg-white py-2.5 pr-4 pl-10 text-sm font-bold placeholder:font-medium placeholder:opacity-50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5" role="tablist" aria-label="Filter ledger accounts">
              {[
                { id: 'all' as const, label: `All (${customers.length})` },
                { id: 'due' as const, label: `Pending Due (${summary.customersWithDue})` },
                { id: 'settled' as const, label: `Settled (${summary.settledCustomers})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`whitespace-nowrap rounded-full border-2 border-(--ink) px-3.5 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                    filter === tab.id ? 'bg-(--ink) text-(--paper)' : 'bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowAddForm((s) => !s)}
              aria-expanded={showAddForm}
              className="kt-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-(--tang) px-4 py-2 text-sm font-extrabold text-(--ink)"
            >
              <UserPlus className="h-4 w-4" />
              Add Customer
            </button>
          </div>
        </div>

        {/* Collapsible Add Customer Form */}
        <AnimatePresence>
          {showAddForm && (
            <motion.form
              onSubmit={handleAddCustomer}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="kt-sticker mt-5 rounded-[26px] bg-(--butter)/45 p-6">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="kt-display text-2xl">Add New Khata Customer</h3>
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="text-xs font-extrabold underline underline-offset-2"
                  >
                    Close
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label htmlFor="dd-cust-name" className="block text-xs font-extrabold uppercase opacity-70">
                      Customer Name *
                    </label>
                    <input
                      id="dd-cust-name"
                      type={privacy.hideCustomerDetails ? 'password' : 'text'}
                      value={custName}
                      onChange={(e) => {
                        setCustName(e.target.value);
                        setFormError(null);
                      }}
                      placeholder={privacy.hideCustomerDetails ? 'Hidden' : 'e.g. Mahesh Bakery'}
                      className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label htmlFor="dd-cust-tag" className="block text-xs font-extrabold uppercase opacity-70">
                      Lane / Shop Tag
                    </label>
                    <input
                      id="dd-cust-tag"
                      type={privacy.hideCustomerDetails ? 'password' : 'text'}
                      value={custTag}
                      onChange={(e) => setCustTag(e.target.value)}
                      placeholder={privacy.hideCustomerDetails ? 'Hidden' : 'e.g. Bus Stand'}
                      className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label htmlFor="dd-cust-phone" className="block text-xs font-extrabold uppercase opacity-70">
                      Phone (10 digits)
                    </label>
                    <input
                      id="dd-cust-phone"
                      type={privacy.hideCustomerDetails ? 'password' : 'tel'}
                      value={custPhone}
                      onChange={(e) => {
                        setCustPhone(e.target.value);
                        setFormError(null);
                      }}
                      placeholder={privacy.hideCustomerDetails ? 'Hidden' : '98480...'}
                      className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label htmlFor="dd-cust-opening" className="block text-xs font-extrabold uppercase opacity-70">
                      Opening Due (₹)
                    </label>
                    <input
                      id="dd-cust-opening"
                      type={privacy.maskAmounts ? 'password' : 'number'}
                      inputMode="numeric"
                      min={0}
                      value={custOpening}
                      onChange={(e) => setCustOpening(e.target.value)}
                      className="mt-1 w-full rounded-[14px] border-2 border-(--ink) bg-white px-3.5 py-2 text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                {formError && <p className="mt-3 text-xs font-extrabold text-red-700">{formError}</p>}

                <div className="mt-4">
                  <button
                    type="submit"
                    className="kt-btn inline-flex items-center gap-1.5 rounded-full bg-(--ink) px-5 py-2.5 text-sm font-extrabold text-(--paper)"
                  >
                    <Plus className="h-4 w-4" />
                    Save Customer
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {/* Customer List */}
        <div className="mt-6 space-y-3">
          {filteredCustomers.length === 0 ? (
            <div className="kt-sticker-sm rounded-[24px] bg-white p-8 text-center">
              <p className="text-lg font-extrabold">No matching customers found.</p>
              <p className="mt-1 text-sm font-medium opacity-70">Clear your search filter or add a new customer account.</p>
            </div>
          ) : (
            filteredCustomers.map((customer, index) => {
              const custTxs = transactions.filter((t) => t.customerId === customer.id);
              const isOpen = expandedId === customer.id;
              const accessibleSummary = getAccessibleCustomerSummary(customer, index, privacy);
              const maskedDisplayName = maskCustomerName(customer.name, index, privacy.hideCustomerDetails);

              return (
                <article
                  key={customer.id}
                  aria-label={accessibleSummary}
                  className="kt-sticker-sm overflow-hidden rounded-[22px] bg-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                    <div className="flex items-center gap-3.5">
                      <span
                        aria-hidden="true"
                        className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] border-2 border-(--ink) text-base font-black ${
                          customer.balance > 0 ? 'bg-(--butter)' : 'bg-(--mint)'
                        }`}
                      >
                        {maskCustomerInitial(customer.name, privacy.hideCustomerDetails)}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-black">{maskedDisplayName}</h3>
                          <span
                            className={`rounded-full border border-(--ink) px-2.5 py-0.5 text-[11px] font-extrabold ${
                              customer.balance > 0 ? 'bg-(--pink)/60' : 'bg-(--mint)'
                            }`}
                          >
                            {customer.balance > 0 ? 'Pending' : 'Settled'}
                          </span>
                        </div>
                        <p className="text-xs font-bold opacity-65">
                          {maskContactDetails(customer.tag, customer.phone, privacy.hideCustomerDetails)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="mr-1 text-right tabular-nums">
                        <p className="text-[11px] font-extrabold uppercase opacity-60">Balance</p>
                        <p
                          className="text-xl font-black"
                          aria-label={getAccessibleBalanceLabel(customer.balance, 'Balance', privacy.maskAmounts)}
                        >
                          {formatMaskedINR(customer.balance, privacy.maskAmounts)}
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-label={`Prepare udhaar draft for ${maskedDisplayName}`}
                        onClick={() => onQuickAction({ customerId: customer.id, intent: 'ADD_UDHAAR' })}
                        className="whitespace-nowrap rounded-full border-2 border-(--ink) bg-(--butter) px-3 py-1.5 text-xs font-extrabold hover:bg-(--tang)"
                      >
                        + Udhaar
                      </button>

                      <button
                        type="button"
                        aria-label={`Prepare repayment draft for ${maskedDisplayName}`}
                        onClick={() => onQuickAction({ customerId: customer.id, intent: 'REPAYMENT' })}
                        className="whitespace-nowrap rounded-full border-2 border-(--ink) bg-(--mint) px-3 py-1.5 text-xs font-extrabold hover:bg-(--mint-soft)"
                      >
                        - Paid
                      </button>

                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-label={`Toggle transaction history for ${maskedDisplayName}`}
                        onClick={() => setExpandedId(isOpen ? null : customer.id)}
                        className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border-2 border-(--ink) bg-(--paper) px-3 py-1.5 text-xs font-extrabold"
                      >
                        History ({custTxs.length})
                        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t-2 border-(--ink)/15 bg-(--paper)/70 px-5 py-4"
                      >
                        {custTxs.length === 0 ? (
                          <p className="text-xs font-bold opacity-65">
                            {privacy.hideCustomerDetails
                              ? 'No transactions recorded yet for this account.'
                              : `No transactions recorded yet for ${customer.name}.`}
                          </p>
                        ) : (
                          <ul className="space-y-2.5">
                            {custTxs.map((tx) => {
                              const maskedTranscript = maskTranscript(tx.transcript, privacy);
                              return (
                                <li
                                  key={tx.id}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-(--ink)/20 bg-white px-3.5 py-2.5 text-xs font-bold"
                                >
                                  <div>
                                    <span
                                      className={`mr-2 inline-block rounded-full border border-(--ink) px-2 py-0.5 text-[10px] font-black uppercase ${
                                        tx.type === 'udhaar' ? 'bg-(--butter)' : 'bg-(--mint)'
                                      }`}
                                    >
                                      {tx.type === 'udhaar' ? '+ Udhaar' : '- Repaid'}
                                    </span>
                                    <span>{maskTransactionNote(tx.note, privacy.hideCustomerDetails)}</span>
                                    <span className="ml-2 rounded-md bg-(--lilac-soft) px-1.5 py-0.5 text-[10px] font-extrabold uppercase">
                                      {tx.source}
                                    </span>
                                    {maskedTranscript && (
                                      <span className="mt-1 block text-[11px] font-medium italic opacity-65">
                                        {maskedTranscript}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-right tabular-nums">
                                    <span className="block text-sm font-black">
                                      {privacy.maskAmounts
                                        ? tx.type === 'udhaar'
                                          ? '+₹ •••••'
                                          : '-₹ •••••'
                                        : `${tx.type === 'udhaar' ? '+' : '-'}${formatINR(tx.amount)}`}
                                    </span>
                                    <span className="block text-[11px] opacity-60">
                                      After: {formatMaskedINR(tx.balanceAfter, privacy.maskAmounts)}
                                    </span>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
