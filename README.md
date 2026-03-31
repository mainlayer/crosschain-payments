# crosschain-payments
![CI](https://github.com/mainlayer/crosschain-payments/actions/workflows/ci.yml/badge.svg) ![License](https://img.shields.io/badge/license-MIT-blue)

Accept payments from users on any major network — Mainlayer handles the routing and settlement so your app doesn't have to.

## Install

```bash
npm install @mainlayer/sdk
```

## Quickstart

```typescript
import { PaymentRouter } from "./src/payment-router";

const router = new PaymentRouter(process.env.MAINLAYER_API_KEY!);

const result = await router.route({
  sourceChain: "polygon",
  senderAddress: "0xUserWallet",
  recipientAddress: "0xYourWallet",
  amount: 999,
  currency: "usd",
  successUrl: "https://yourapp.com/success",
});

// Redirect user to result.checkoutUrl
```

## Supported chains

`ethereum` · `polygon` · `arbitrum` · `optimism` · `base`

Add a new chain by implementing the `normalizeAmount()` interface and registering it in `PaymentRouter`.

## How it works

`PaymentRouter` normalizes amounts per-chain and delegates to Mainlayer, which handles bridging, settlement, and payment confirmation. Your app only ever talks to one API.

📚 [mainlayer.fr](https://mainlayer.fr)
