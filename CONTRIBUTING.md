# Contributing

Thanks for taking an interest in Dukaan Dost.

## Before opening a change

- Keep the shopkeeper workflow simple, fast, and usable on a mobile screen.
- Preserve the **review before save** interaction for ledger-changing actions.
- Do not silently choose between duplicate customer matches.
- Keep financial calculations in the ledger utility layer rather than duplicating them in UI components.
- Be explicit about browser-only storage and privacy limitations. Screen masking must never be described as encryption.
- Do not introduce paid APIs, private registries, or required secrets without discussing the impact on the free-to-run project.

## Local development

1. Install [Bun](https://bun.sh/).
2. Clone the repository.
3. Run `bun install --frozen-lockfile`.
4. Run `bun run dev` and open [http://localhost:3000](http://localhost:3000).

Before submitting a change, run:

```bash
bun run lint
bun run test
bun run build
```

## Parser and ledger changes

When changing voice parsing, include examples for the supported Telugu-script, Tenglish, and English patterns where applicable. Consider ambiguous customer names, missing amounts, balance queries, cancellations, and unsupported phrases.

When changing ledger calculations, consider positive amounts, invalid amounts, full and partial repayments, overpayments, settled accounts, and summary totals.

## Pull requests

Please include:

- A short description of the user problem and the proposed change.
- Screenshots or a short recording for visible UI changes.
- The commands you ran and their results.
- Any new limitations, permissions, environment variables, or setup steps.
