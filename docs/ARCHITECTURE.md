# XamSwap Architecture

## Overview

XamSwap is a cross-chain swap application that enables instant exchanges between XRP (XRP Ledger) and SOL (Solana). The application is built as a Xaman xApp, running natively inside the Xaman wallet's built-in browser for seamless wallet integration.

## Tech Stack

- **Frontend**: Vanilla JS + Vite (lightweight, fast builds)
- **Wallet Integration**: Xumm Universal SDK (OAuth2 PKCE + xApp OTT)
- **XRPL Client**: xrpl.js v4 (WebSocket connection to XRPL mainnet)
- **Deployment**: Vercel (static + edge functions)
- **Backend API**: Go/Fiber service for order management and bridge relay

## Architecture Diagram

```
User (Xaman App)
  │
  ├─ xApp Mode: Opens inside Xaman browser
  │   ├─ OTT → JWT authentication
  │   └─ openSignRequest() for native signing
  │
  └─ Web Mode: Opens in external browser
      ├─ OAuth2 PKCE authentication
      └─ createAndSubscribe() with WebSocket
  │
  ├─ Frontend (Vite SPA)
  │   ├─ Swap Interface (XRP ↔ SOL)
  │   ├─ Pool Dashboard (AMM liquidity)
  │   ├─ Bridge Interface (cross-chain)
  │   └─ Portfolio Tracker
  │
  ├─ Price Oracle
  │   └─ CoinGecko API → cached rates
  │
  └─ Backend API (api.xamswap.com)
      ├─ POST /api/v1/webhook (Xaman callbacks)
      ├─ POST /api/v1/accept-nft (order settlement)
      └─ GET /health
```

## Swap Flow

1. User connects wallet via Xaman (xApp OTT or OAuth2)
2. Frontend fetches live XRP/SOL rates from price oracle
3. User enters amount, receiving address, and refund address
4. Frontend creates an XRPL transaction payload via Xumm SDK
5. User signs the transaction in Xaman
6. Backend processes the order and executes the cross-chain bridge
7. Destination tokens are sent to the receiving address

## Security

- Non-custodial: user signs all transactions directly
- No private keys stored server-side
- All XRPL communication via WebSocket (encrypted)
- Xaman SDK handles wallet authentication
- Rate limiting on all API endpoints

## Directory Structure

```
xamswap/
├── src/
│   ├── main.js              # App entry point
│   ├── styles.css            # Global styles
│   ├── config/
│   │   ├── chains.ts         # Network configuration
│   │   └── tokens.ts         # Supported token definitions
│   ├── services/
│   │   ├── priceOracle.ts    # Price fetching + caching
│   │   ├── orderManager.ts   # Swap order lifecycle
│   │   └── xrplClient.ts     # XRPL WebSocket client
│   ├── hooks/
│   │   └── useWallet.ts      # Wallet state management
│   ├── utils/
│   │   ├── format.ts         # Formatting helpers
│   │   └── analytics.ts      # Event tracking
│   └── types/
│       └── index.ts          # TypeScript interfaces
├── tests/
│   └── swap.test.ts          # Unit tests
├── api/
│   └── accept-offer.js       # Vercel edge function
├── public/
│   ├── assets/               # Static assets
│   ├── help.html             # Help center
│   └── tos.html              # Terms of service
└── docs/
    └── ARCHITECTURE.md        # This file
```
