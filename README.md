<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Dukaan Dost

Dukaan Dost is a voice-first udhaar ledger for kirana stores. Voice commands are parsed locally by a deterministic rule-based parser; no Gemini API key or external AI service is required.

## Run locally

**Prerequisite:** Node.js

1. Install dependencies: `npm install`
2. Start the development server: `npm run dev`
3. Open `http://localhost:3000`

## Run with Docker

Build and start the production app with Docker Compose:

```sh
docker compose up --build --pull always
```

Open `http://localhost:3000`. The app stores ledger data in the browser's local storage.
