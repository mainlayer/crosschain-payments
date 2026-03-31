import MainlayerSDK from "@mainlayer/sdk";
import { EthereumChain } from "./chains/ethereum";
import { PolygonChain } from "./chains/polygon";

export type ChainId = "ethereum" | "polygon" | "arbitrum" | "optimism" | "base";

export interface CrossChainPaymentOptions {
  sourceChain: ChainId;
  senderAddress: string;
  recipientAddress: string;
  amount: number;
  currency: string;
  productId?: string;
  successUrl?: string;
  cancelUrl?: string;
}

export interface CrossChainPaymentResult {
  sessionId: string;
  checkoutUrl: string;
  sourceChain: ChainId;
  normalizedAmount: number;
  currency: string;
  expiresAt: string;
}

/**
 * Routes cross-chain payments through Mainlayer, abstracting the complexity
 * of bridging, gas estimation, and multi-chain liquidity.
 *
 * Regardless of which chain the sender is on, Mainlayer handles settlement.
 */
export class PaymentRouter {
  private client: MainlayerSDK;
  private chains: Map<ChainId, { normalizeAmount: (amount: number) => number }>;

  constructor(apiKey: string) {
    this.client = new MainlayerSDK({ apiKey });

    // Register supported source chains
    this.chains = new Map([
      ["ethereum", new EthereumChain()],
      ["polygon", new PolygonChain()],
      ["arbitrum", { normalizeAmount: (a: number) => a }],
      ["optimism", { normalizeAmount: (a: number) => a }],
      ["base", { normalizeAmount: (a: number) => a }],
    ]);
  }

  /**
   * Route a payment from any supported chain through Mainlayer.
   * Returns a hosted checkout URL — the sender completes payment in their wallet.
   */
  async route(options: CrossChainPaymentOptions): Promise<CrossChainPaymentResult> {
    const chain = this.chains.get(options.sourceChain);
    if (!chain) {
      throw new Error(`Unsupported source chain: ${options.sourceChain}`);
    }

    // Normalize amount for the source chain (e.g. handle decimal differences)
    const normalizedAmount = chain.normalizeAmount(options.amount);

    const session = await this.client.payments.create({
      customer: options.senderAddress,
      recipient: options.recipientAddress,
      amount: normalizedAmount,
      currency: options.currency,
      product: options.productId,
      metadata: {
        source_chain: options.sourceChain,
        original_amount: options.amount,
      },
      success_url: options.successUrl ?? "https://yourapp.com/success",
      cancel_url: options.cancelUrl ?? "https://yourapp.com/cancel",
    });

    return {
      sessionId: session.id,
      checkoutUrl: session.url,
      sourceChain: options.sourceChain,
      normalizedAmount,
      currency: options.currency,
      expiresAt: session.expires_at,
    };
  }

  /**
   * List all chains supported for routing.
   */
  supportedChains(): ChainId[] {
    return Array.from(this.chains.keys());
  }
}
