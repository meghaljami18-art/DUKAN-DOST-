# Dukaan Dost

**A voice-first digital udhaar ledger for Indian kirana stores.**

Dukaan Dost helps shopkeepers record customer credit (udhaar), repayments, and outstanding balances through simple voice commands. It is designed around a practical principle:

> **Voice In, Private Visual Out** — speak to record a transaction, then review the details on screen before saving. Financial information is displayed rather than read aloud.

## The problem

Many small kirana stores still track customer credit in paper notebooks. During busy hours, writing every sale or repayment can interrupt the shopkeeper's work. Handwritten records can also be difficult to search and maintain.

## The solution

Dukaan Dost provides a simple, mobile-first ledger experience. A shopkeeper can use voice input to describe a credit transaction or repayment, review the interpreted details, and confirm the entry. Customer balances and transaction history can then be viewed in the app.

## Key product principles

- **Voice-first interaction:** reduce repetitive typing when recording transactions.
- **Review before saving:** let the shopkeeper verify and correct the interpreted transaction.
- **Private visual feedback:** show financial details on screen instead of speaking them aloud.
- **Simple mobile experience:** prioritize clear controls and practical use on Android phones.
- **No paid AI API required for the current parser:** voice commands are handled by a deterministic, rule-based parser; the project does not require a Gemini API key or external AI service.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| Animation | Motion |
| Server | Node.js, Express |
| Development runtime / package manager | Bun (lockfile: `bun.lock`) |

## Run locally

### Prerequisites

- [Bun](https://bun.sh/) installed
- Git

### Setup

```bash
git clone https://github.com/meghaljami18-art/DUKAN-DOST-.git
cd DUKAN-DOST-
bun install --frozen-lockfile
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Available scripts

| Command | Purpose |
|---|---|
| `bun run dev` | Start the development server |
| `bun run build` | Build the frontend and bundle the Express server |
| `bun run start` | Start the production server (after building) |
| `bun run lint` | Run the TypeScript check |
| `bun run clean` | Remove generated build output |

## Run with Docker

Docker Compose is also provided:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000).

To stop the service:

```bash
docker compose down
```

## Environment configuration

The current server supports one environment variable:

| Variable | Description | Default |
|---|---|---|
| `PORT` | Port used by the Express server | `3000` |

You can copy `.env.example` to `.env` if you want to set a different port.

## Data storage and privacy

**Current storage model:** ledger data is stored in the browser's local storage.

This means:
- Data is local to the browser and device where it was entered.
- It does not automatically synchronize between devices or browsers.
- Clearing browser data or local storage can remove saved ledger records.
- The current Express server exposes a health-check endpoint; it is not currently a cloud ledger database or authentication service.

For important records, do not treat the current prototype as a substitute for a backed-up production accounting system.

## Current scope and future improvements

The repository currently provides the app experience and a rule-based voice-command parsing approach. Potential future improvements include:

- Secure shopkeeper authentication and isolated shop accounts.
- A server-side database with reliable backups and synchronization.
- Exportable and printable transaction receipts.
- Stronger multilingual and regional-language voice handling.
- Automated tests for transaction parsing and ledger calculations.

These are improvement areas, not claims that the features are already implemented.

## Contributing

Contributions, bug reports, and practical suggestions are welcome. When proposing a change, please explain the user problem it solves and keep the shopkeeper workflow simple and reliable.

## License

No license is currently specified in this repository. Until a license is added, reuse and redistribution permissions should not be assumed.
