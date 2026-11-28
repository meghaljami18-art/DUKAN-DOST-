export type TransactionType = 'udhaar' | 'repayment';

export type CommandIntent = 'ADD_UDHAAR' | 'REPAYMENT' | 'CHECK_BALANCE' | 'UNKNOWN';

export interface Customer {
  id: string;
  name: string;
  nickname?: string;
  tag: string; // e.g., "Lane 2 · Dairy", "Main Road"
  phone: string;
  balance: number; // Positive = customer owes shopkeeper
  updatedAt: string;
}

export interface LedgerTransaction {
  id: string;
  customerId: string;
  customerName: string;
  type: TransactionType;
  amount: number;
  note: string;
  source: 'voice' | 'manual';
  transcript?: string;
  timestamp: string;
  balanceAfter: number;
}

export interface ParsedVoiceCommand {
  rawText: string;
  intent: CommandIntent;
  customerQuery: string;
  amount: number | null;
  note: string;
  confidence: number;
  languageHint: 'te-en' | 'te' | 'en';
}

export interface PendingDraft {
  id: string;
  intent: 'ADD_UDHAAR' | 'REPAYMENT';
  rawText: string;
  customerQuery: string;
  matchedCustomers: Customer[];
  selectedCustomerId: string | null;
  amount: number;
  note: string;
  source: 'voice' | 'manual';
}
