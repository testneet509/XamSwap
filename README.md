# XamSwap

Instant cross-chain swaps between XRP and SOL. Non-custodial, powered by the XRP Ledger DEX and Xaman wallet.

## Features

- **XRP ↔ SOL Swaps** — Cross-chain exchange with live pricing
- **Non-Custodial** — All transactions signed directly in your Xaman wallet
- **Xaman xApp** — Runs natively inside Xaman for seamless UX
- **Near-Zero Fees** — Only the standard XRPL network fee + 0.3% swap fee
- **Instant Settlement** — 3-5 second finality on XRP Ledger

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:4200](http://localhost:4200) in your browser.

## Build

```bash
npm run build
```

Output goes to `dist/`.

## Testing

```bash
npm test
```

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for technical details.

## Environment

- Node.js 22+
- Xumm SDK (API key required — register at [apps.xaman.dev](https://apps.xaman.dev))

## License

MIT
