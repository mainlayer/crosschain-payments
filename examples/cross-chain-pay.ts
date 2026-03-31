/**
 * Example: route a payment from Polygon through Mainlayer.
 *
 *   MAINLAYER_API_KEY=ml_... npx ts-node examples/cross-chain-pay.ts
 */

import { PaymentRouter } from "../src/payment-router";

async function main() {
  const router = new PaymentRouter(process.env.MAINLAYER_API_KEY ?? "ml_demo");

  console.log("Supported chains:", router.supportedChains());

  const result = await router.route({
    sourceChain: "polygon",
    senderAddress: "0xSenderWallet",
    recipientAddress: "0xRecipientWallet",
    amount: 999,
    currency: "usd",
    productId: "premium-access",
    successUrl: "https://yourapp.com/success",
    cancelUrl: "https://yourapp.com/cancel",
  });

  console.log("Payment session:", result.sessionId);
  console.log("Checkout URL:", result.checkoutUrl);
  console.log("Source chain:", result.sourceChain);
  console.log("Expires at:", result.expiresAt);
}

main().catch(console.error);
