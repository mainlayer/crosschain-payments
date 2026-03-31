import MainlayerSDK from "@mainlayer/sdk";
import { EthereumChain } from "./chains/ethereum";
import { PolygonChain } from "./chains/polygon";

export type ChainId = "ethereum" | "polygon" | "arbitrum" | "optimism" | "base";

export interface ChainAdapter {
  normalizeAmount: (amount: number) => number;
  validateAddress: (address: string) => boolean;
  chainName: string;
}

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
 * Routes payments from any supported blockchain through Mainlayer.
 *
 * Mainlayer abstracts away bridging complexity, gas estimation, and cross-chain
 * settlement. Just specify the source chain and Mainlayer handles the rest.
 *
 * Supported chains:
 * - Ethereum (mainnet)
 * - Polygon
 * - Arbitrum One
 * - Optimism
 * - Base
 *
 * @example
 * const router = new PaymentRouter(process.env.MAINLAYER_API_KEY!);
 *
 * const result = await router.route({
 *   sourceChain: "polygon",
 *   senderAddress: "0x...",
 *   recipientAddress: "0x...",
 *   amount: 9999, // in cents
 *   currency: "usd",
 * });
 *
 * window.location.href = result.checkoutUrl;
 */
export class PaymentRouter {
  private client: MainlayerSDK;
  private chains: Map<ChainId, ChainAdapter>;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("Mainlayer API key is required");
    }

    this.client = new MainlayerSDK({ apiKey });

    // Register supported chains with their adapters
    this.chains = new Map([
      ["ethereum", new EthereumChain()],
      ["polygon", new PolygonChain()],
      [
        "arbitrum",
        {
          normalizeAmount: (a: number) => a,
          validateAddress: (addr: string) => /^0x[a-fA-F0-9]{40}$/.test(addr),
          chainName: "Arbitrum One",
        },
      ],
      [
        "optimism",
        {
          normalizeAmount: (a: number) => a,
          validateAddress: (addr: string) => /^0x[a-fA-F0-9]{40}$/.test(addr),
          chainName: "Optimism",
        },
      ],
      [
        "base",
        {
          normalizeAmount: (a: number) => a,
          validateAddress: (addr: string) => /^0x[a-fA-F0-9]{40}$/.test(addr),
          chainName: "Base",
        },
      ],
    ]);
  }

  /**
   * Route a payment through Mainlayer from any supported chain.
   *
   * @param options Payment routing options
   * @returns Hosted checkout session
   * @throws Error if validation fails or routing fails
   *
   * @example
   * const result = await router.route({
   *   sourceChain: "polygon",
   *   senderAddress: "0x...",
   *   recipientAddress: "0x...",
   *   amount: 9999,
   *   currency: "usd",
   *   successUrl: "https://myapp.com/success",
   * });
   */
  async route(options: CrossChainPaymentOptions): Promise<CrossChainPaymentResult> {
    // Validate chain support
    const chain = this.chains.get(options.sourceChain);
    if (!chain) {
      throw new Error(
        `Unsupported source chain: ${options.sourceChain}. ` +
        `Supported: ${this.supportedChains().join(", ")}`
      );
    }

    // Validate addresses
    if (!chain.validateAddress(options.senderAddress)) {
      throw new Error(
        `Invalid sender address for ${chain.chainName}: ${options.senderAddress}`
      );
    }
    if (!chain.validateAddress(options.recipientAddress)) {
      throw new Error(
        `Invalid recipient address for ${chain.chainName}: ${options.recipientAddress}`
      );
    }

    // Validate amount
    if (options.amount <= 0) {
      throw new Error("Amount must be greater than 0");
    }

    try {
      // Normalize amount for the source chain (e.g., handle decimal differences)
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

      if (!session.url || !session.id) {
        throw new Error("Invalid response from payment service");
      }

      return {
        sessionId: session.id,
        checkoutUrl: session.url,
        sourceChain: options.sourceChain,
        normalizedAmount,
        currency: options.currency,
        expiresAt: session.expires_at,
      };
    } catch (error) {
      console.error("[PaymentRouter] Routing failed:", error);
      throw new Error(
        `Failed to route payment on ${chain.chainName}: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    }
  }

  /**
   * Get list of all supported chains.
   */
  supportedChains(): ChainId[] {
    return Array.from(this.chains.keys());
  }

  /**
   * Get chain information by ID.
   */
  getChainInfo(chainId: ChainId): ChainAdapter | undefined {
    return this.chains.get(chainId);
  }
}
