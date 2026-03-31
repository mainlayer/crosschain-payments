/**
 * Ethereum chain adapter — placeholder.
 *
 * Add chain-specific logic here (e.g. gas estimation, token approvals,
 * EIP-2612 permit signatures) before routing through Mainlayer.
 */
export class EthereumChain {
  readonly id = "ethereum";
  readonly name = "Ethereum Mainnet";
  readonly nativeCurrency = "ETH";

  /**
   * Normalize a raw amount (in smallest unit) for Mainlayer ingestion.
   * Mainlayer accepts amounts in minor units (e.g. cents).
   */
  normalizeAmount(amount: number): number {
    // Ethereum amounts are already in wei; Mainlayer expects USD cents
    // In practice you would convert via a price oracle
    return amount;
  }

  /**
   * Estimate gas cost for a payment transaction on Ethereum.
   * Placeholder — integrate with your gas oracle.
   */
  async estimateGas(_amount: number): Promise<{ gasLimit: bigint; gasPriceGwei: number }> {
    return {
      gasLimit: 21000n,
      gasPriceGwei: 20,
    };
  }
}
