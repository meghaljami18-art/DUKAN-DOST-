# Dukaan Dost

**A voice-first digital khata for Indian kirana stores.**

Dukaan Dost helps kirana shopkeepers record customer credit (udhaar), repayments, and outstanding balances using Telugu, Telugu-English (Tenglish), or English commands. It is built around one principle:

> **Voice In, Private Visual Out.** Speak naturally, review the interpreted transaction on screen, and explicitly confirm before saving. Financial details are displayed rather than read aloud.

> [!NOTE]
> **Current prototype scope:** Dukaan Dost is a browser-based prototype. Ledger records are stored in the current browser's `localStorage`; there is no server-side ledger database, account authentication, or cross-device synchronization. Preloaded customers and transactions are illustrative demo data, not real shop records.

## Why Dukaan Dost?

Paper khatas can be difficult to search and update while a shopkeeper is serving customers. Dukaan Dost explores a faster interaction: speak or type a command, resolve the intended customer, verify the amount, and save the entry.

## Features

- **Voice and text input:** Use browser speech recognition where supported, or type a command and try built-in examples.
- **Regional-language command parsing:** A built-in deterministic, rule-based parser recognizes supported Telugu-script, Tenglish, and English patterns. It runs in the browser and does not require an external AI API key.
- **Customer disambiguation:** If a name matches multiple customer records, choose the correct account instead of silently selecting one.
- **Review before saving:** Transaction drafts can be edited and show the previous and projected balance before confirmation.
- **Udhaar and repayment tracking:** Record credit and repayments, view customer balances, and inspect transaction history.
- **Repayment safeguards:** Invalid amounts and repayments greater than the customer's current due are rejected.
- **Privacy masking:** Hide monetary amounts and/or customer details on screen. Sensitive details are also masked in relevant status messages and accessible labels.
- **Customer management:** Add customers, search the ledger, and filter accounts by due or settled status.
- **CSV export:** Export customer ledger data after explicitly revealing details when privacy masking is enabled.
- **Responsive interface:** Designed for a practical mobile-first experience.

## Product Screenshots

The following screens show the current browser prototype. All preloaded customer names, balances, and transactions are illustrative demo data.

| Landing Page | Voice Desk |
|---|---|
| ![Dukaan Dost landing page](01-landing-page.png) | ![Voice Desk command parser](02-voice-desk.png) |

| Customer Ledger | Credit Estimator |
|---|---|
| ![Customer ledger and balances](03-customer-ledger.png) | ![Illustrative credit estimator](04-credit-estimator.png) |

| Demo Walkthrough | How It Works |
|---|---|
| ![Voice command demo walkthrough](05-demo-walkthrough.png) | ![How the workflow works](06-how-it-works.png) |

| FAQ | Footer |
|---|---|
| ![Frequently asked questions](07-faq.png) | ![Dukaan Dost footer](08-footer.png) |

## How the voice workflow works

1. **Speak or type** a supported command, for example: `Ramesh ki 500 rupees udhaar add cheyyi`.
2. **Resolve the customer.** If more than one account matches, select the intended customer.
3. **Review the draft.** Check the transaction type, amount, note, previous balance, and projected balance.
4. **Confirm or cancel.** Only explicit confirmation writes the transaction to the local ledger.

Balance queries, edits, and cancellations do not themselves create ledger transactions.

## Technology

| Area | Technology |
|---|---|
| UI | React 19, TypeScript |
| Build tooling | Vite 8 |
| Styling | Tailwind CSS v4 |
| Animation | Motion |
| Icons | Lucide React |
| Server | Node.js, Express 4 |
| Browser persistence | `localStorage` |
| Package manager / lockfile | Bun / `bun.lock` |

## Run locally

### Prerequisites

- [Bun](https://bun.sh/)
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
| `bun run dev` | Start the Express + Vite development server |
| `bun run build` | Build the frontend and bundle the Express server |
| `bun run start` | Start the production server after building |
| `bun run lint` | Run the TypeScript compiler check |
| `bun run test` | Run the utility test suites through `tsx` |
| `bun run clean` | Remove generated build output |

## Run with Docker

Docker and Docker Compose configuration are included.

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). Stop the service with:

```bash
docker compose down
```

The Dockerized server serves the application; it does not turn browser `localStorage` into a shared server-side database.

## Data, privacy, and limitations

Understand these boundaries before using the prototype with real customer information:

- **Local-only storage:** customer records, transactions, and privacy preferences are saved in the browser's `localStorage` on that device and browser.
- **No cloud backup or sync:** records do not automatically move between devices or browsers. Clearing site data, changing browsers, or losing the device can make local records unavailable.
- **Privacy mode is screen masking, not encryption:** it masks selected information in the interface. It does not encrypt browser storage or protect data from someone with access to the browser/device.
- **CSV files are sensitive:** exported files contain customer information. The app requires details to be revealed before export; handle downloaded CSV files securely.
- **Speech recognition depends on the browser:** microphone input requires browser support and permission. Speech recognition behavior, language accuracy, and network requirements depend on the browser implementation. Text input and sample commands are available as alternatives.
- **Rule-based parsing, not an AI service:** the current parser uses deterministic matching rules. It is not a general-purpose language model and may not understand every dialect, phrase, or amount expression.
- **Demo records are fictional examples:** preloaded names, phone numbers, balances, and transactions are illustrative. Use the reset action only when you intend to restore the sample dataset.
- **No production account system:** the current Express API exposes a health-check endpoint; authentication, per-shopkeeper data isolation, a server database, and automated cloud backups are not implemented.

Do not treat the current prototype as a production accounting system or the sole copy of important financial records.

## Project structure

```text
.
├── src/
│   ├── components/     # Voice desk, ledger, navigation, FAQ, and UI components
│   ├── data/           # Illustrative demo data and product copy
│   ├── utils/          # Ledger calculations, voice parsing, and privacy helpers
│   ├── types/          # Shared TypeScript types
│   ├── App.tsx         # Application state and page composition
│   └── main.tsx        # React entry point
├── server.ts           # Express server and Vite integration
├── vite.config.ts
├── Dockerfile
├── docker-compose.yml
└── package.json
```

For a deeper explanation of the current data flow and system boundaries, see [Architecture](docs/ARCHITECTURE.md).

## Roadmap

Potential next steps—not features currently provided by this repository:

- Secure shopkeeper sign-in and isolated shop accounts.
- Server-side database, synchronization, and backup/restore.
- More extensive Telugu and regional speech coverage, including noisy-shop testing.
- Automated end-to-end tests and continuous integration.
- Safer operational controls for production use and customer-data retention.

## Contributing

Bug reports, accessibility improvements, parser examples, and practical feedback are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md) before proposing changes.

## License

No license has been added yet. Until the repository includes an explicit license, do not assume that reuse, modification, or redistribution is permitted.
