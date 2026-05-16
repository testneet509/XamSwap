import { describe, it, expect } from "vitest";
import { calculateSwapOutput } from "../src/services/priceOracle";
import { isValidXrplAddress, isValidSolanaAddress, formatAmount, xrpToDrops } from "../src/utils/format";

const mockPrices = {
  xrpUsd: 2.15,
  solUsd: 148.5,
  xrpSol: 0.01447,
  solXrp: 69.07,
  lastUpdated: Date.now(),
};

describe("calculateSwapOutput", () => {
  it("calculates XRP to SOL correctly", () => {
    const result = calculateSwapOutput(100, "xrp-sol", mockPrices);
    expect(result.output).toBeGreaterThan(0);
    expect(result.fee).toBeGreaterThan(0);
    expect(result.output).toBeLessThan(100 * mockPrices.xrpSol);
  });

  it("calculates SOL to XRP correctly", () => {
    const result = calculateSwapOutput(1, "sol-xrp", mockPrices);
    expect(result.output).toBeGreaterThan(0);
    expect(result.output).toBeLessThan(1 * mockPrices.solXrp);
  });

  it("applies fee correctly", () => {
    const result = calculateSwapOutput(1000, "xrp-sol", mockPrices);
    const gross = 1000 * mockPrices.xrpSol;
    const expectedFee = gross * 0.003;
    expect(Math.abs(result.fee - expectedFee)).toBeLessThan(0.0001);
  });
});

describe("address validation", () => {
  it("validates XRPL addresses", () => {
    expect(isValidXrplAddress("rHsZRygX3GX6nCoYqZinM2VTYyLeTqnXQL")).toBe(true);
    expect(isValidXrplAddress("rDhaMWbDfThjoSG2av3Z7LahMq6t6VkTDU")).toBe(true);
    expect(isValidXrplAddress("invalid")).toBe(false);
    expect(isValidXrplAddress("")).toBe(false);
    expect(isValidXrplAddress("0x1234567890abcdef")).toBe(false);
  });

  it("validates Solana addresses", () => {
    expect(isValidSolanaAddress("11111111111111111111111111111111")).toBe(true);
    expect(isValidSolanaAddress("abc")).toBe(false);
    expect(isValidSolanaAddress("")).toBe(false);
  });
});

describe("formatAmount", () => {
  it("formats zero", () => {
    expect(formatAmount(0)).toBe("0");
  });

  it("formats small amounts", () => {
    expect(formatAmount(0.0000001)).toBe("<0.000001");
  });

  it("removes trailing zeros", () => {
    expect(formatAmount(1.5, 6)).toBe("1.5");
  });
});

describe("xrpToDrops", () => {
  it("converts correctly", () => {
    expect(xrpToDrops(1)).toBe("1000000");
    expect(xrpToDrops(0.000001)).toBe("1");
    expect(xrpToDrops(100.5)).toBe("100500000");
  });
});
