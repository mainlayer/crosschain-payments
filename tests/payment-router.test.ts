import { describe, it, expect, vi, beforeEach } from "vitest";

const mockPaymentCreate = vi.fn();

vi.mock("@mainlayer/sdk", () => ({
  default: vi.fn().mockImplementation(() => ({
    payments: {
      create: mockPaymentCreate,
    },
  })),
}));

import { PaymentRouter } from "../src/payment-router";

const mockSession = {
  id: "pay_xyz",
  url: "https://checkout.mainlayer.fr/pay_xyz",
  expires_at: "2025-06-01T00:00:00Z",
};

describe("PaymentRouter", () => {
  let router: PaymentRouter;

  beforeEach(() => {
    vi.clearAllMocks();
    router = new PaymentRouter("ml_test");
  });

  it("lists supported chains", () => {
    const chains = router.supportedChains();
    expect(chains).toContain("ethereum");
    expect(chains).toContain("polygon");
    expect(chains).toContain("arbitrum");
  });

  it("routes a payment from ethereum", async () => {
    mockPaymentCreate.mockResolvedValue(mockSession);
    const result = await router.route({
      sourceChain: "ethereum",
      senderAddress: "0xSender",
      recipientAddress: "0xRecipient",
      amount: 999,
      currency: "usd",
    });
    expect(result.sessionId).toBe("pay_xyz");
    expect(result.sourceChain).toBe("ethereum");
    expect(result.checkoutUrl).toContain("mainlayer.fr");
  });

  it("routes a payment from polygon", async () => {
    mockPaymentCreate.mockResolvedValue(mockSession);
    const result = await router.route({
      sourceChain: "polygon",
      senderAddress: "0xSender",
      recipientAddress: "0xRecipient",
      amount: 500,
      currency: "usd",
    });
    expect(result.normalizedAmount).toBe(500);
  });

  it("throws for unsupported chain", async () => {
    await expect(
      router.route({
        sourceChain: "unsupported" as any,
        senderAddress: "0xS",
        recipientAddress: "0xR",
        amount: 100,
        currency: "usd",
      })
    ).rejects.toThrow("Unsupported source chain");
  });

  it("passes source chain metadata to Mainlayer", async () => {
    mockPaymentCreate.mockResolvedValue(mockSession);
    await router.route({
      sourceChain: "base",
      senderAddress: "0xS",
      recipientAddress: "0xR",
      amount: 100,
      currency: "usd",
    });
    expect(mockPaymentCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        metadata: expect.objectContaining({ source_chain: "base" }),
      })
    );
  });
});
