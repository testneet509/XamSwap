import { BRIDGE_CONFIG } from "../config/chains";

interface PriceData {
  xrpUsd: number;
  solUsd: number;
  xrpSol: number;
  solXrp: number;
  lastUpdated: number;
}

let cachedPrices: PriceData | null = null;
const CACHE_TTL = 30000; // 30s

export async function fetchPrices(): Promise<PriceData> {
  if (cachedPrices && Date.now() - cachedPrices.lastUpdated < CACHE_TTL) {
    return cachedPrices;
  }

  try {
    const res = await fetch(
      "https://api.coingecko.com/api/v3/simple/price?ids=ripple,solana&vs_currencies=usd",
    );
    const data = await res.json();

    const xrpUsd = data.ripple?.usd || 2.15;
    const solUsd = data.solana?.usd || 148.5;
    const xrpSol = xrpUsd / solUsd;
    const solXrp = solUsd / xrpUsd;

    cachedPrices = { xrpUsd, solUsd, xrpSol, solXrp, lastUpdated: Date.now() };
    return cachedPrices;
  } catch {
    // Fallback to hardcoded rates
    return {
      xrpUsd: 2.15,
      solUsd: 148.5,
      xrpSol: 0.0144,
      solXrp: 69.42,
      lastUpdated: Date.now(),
    };
  }
}

export function calculateSwapOutput(
  fromAmount: number,
  direction: "xrp-sol" | "sol-xrp",
  prices: PriceData,
): { output: number; fee: number; priceImpact: number } {
  const rate = direction === "xrp-sol" ? prices.xrpSol : prices.solXrp;
  const gross = fromAmount * rate;
  const fee = gross * (BRIDGE_CONFIG.feePercent / 100);
  const output = gross - fee;
  const priceImpact = fromAmount > 10000 ? 0.1 : fromAmount > 1000 ? 0.05 : 0.01;

  return { output, fee, priceImpact };
}

export function formatRate(direction: "xrp-sol" | "sol-xrp", prices: PriceData): string {
  if (direction === "xrp-sol") {
    return `1 XRP = ${prices.xrpSol.toFixed(6)} SOL`;
  }
  return `1 SOL = ${prices.solXrp.toFixed(2)} XRP`;
}
