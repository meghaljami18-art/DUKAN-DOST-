# Dukaan Dost — Architecture

This document describes the implementation currently present in the repository. It is not a specification of planned cloud or multi-tenant features.

## High-level structure

```text
Browser
  |
  +-- React UI (src/components)
  |     |
  |     +-- Voice / text command input
  |     +-- Customer matching and clarification
  |     +-- Editable transaction confirmation
  |     +-- Customer ledger and summary
  |     +-- Privacy masking and CSV export
  |
  +-- Application state (src/App.tsx)
  |     |
  |     +-- customers
  |     +-- transactions
  |     +-- privacy settings
  |     |
  |     +-- localStorage persistence
  |
  +-- Utility modules (src/utils)
        |
        +-- voiceParser.ts
        +-- ledgerEngine.ts
        +-- privacyMask.ts

Express server
  |
  +-- GET /api/health
  +-- Vite middleware in development
  +-- Static frontend serving in production
```

## Command-to-ledger flow

1. The voice desk accepts typed text or browser SpeechRecognition output.
2. `parseVoiceCommand` in `src/utils/voiceParser.ts` applies deterministic phrase, intent, amount, and customer-name extraction rules.
3. `findMatchingCustomers` resolves a unique customer or returns an ambiguous/not-found result for the UI to handle.
4. A supported transaction creates an editable draft. The UI displays the selected customer and projected balance.
5. The user explicitly confirms. The application calls `applyTransaction` in `src/utils/ledgerEngine.ts`.
6. The ledger engine validates the amount and customer, prevents repayment above the current balance, and returns updated customer and transaction arrays.
7. React state updates, and `src/App.tsx` persists the current ledger and privacy settings to browser `localStorage`.

A balance query does not create a transaction. Editing or cancelling a draft does not write to the ledger.

## Data model

The application maintains two primary collections:

- **Customers:** customer identity and display details, area/tag, phone, current balance, and last-updated timestamp.
- **Transactions:** customer reference, customer name snapshot, transaction type, amount, note, source, optional voice transcript, timestamp, and resulting balance.

The current storage key is `dukaan_dost_ledger_v1`. The browser stores the customer array, transaction array, and privacy settings together as JSON.

## Privacy behavior

The privacy helpers in `src/utils/privacyMask.ts` support independent masking of amounts and customer details. The UI uses these helpers for displayed values, notes, transcripts, status messages, and accessible labels.

This is presentation-layer masking. It does **not** encrypt localStorage or the underlying device. CSV export is gated while masking is active because exported files contain unmasked data.

## Speech input boundary

The application uses the browser's SpeechRecognition or webkitSpeechRecognition implementation when available. The app does not operate its own speech-to-text server. Browser support, permissions, language recognition, and network behavior can vary. A typed-command path and example phrases provide alternatives.

The parser itself is deterministic local rule matching. It does not call a hosted LLM or require an external AI API key.

## Server boundary

`server.ts` runs Express, exposes `GET /api/health`, mounts Vite middleware during development, and serves the built frontend in production. It does not currently provide ledger CRUD endpoints, authentication, database access, tenant isolation, or cloud synchronization.

## Important production gaps

Before handling real shopkeeper accounts or relying on the app for business records, the system needs a designed and tested server-side persistence model, authentication and authorization, tenant isolation, backups, migration strategy, secure data transport, operational monitoring, and a recovery process. Those capabilities are not implied by the current local prototype.
