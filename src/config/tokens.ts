import type { Token } from "../types";

export const SUPPORTED_TOKENS: Token[] = [
  {
    symbol: "XRP",
    name: "XRP",
    decimals: 6,
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/52.png",
    chain: "xrpl",
  },
  {
    symbol: "SOL",
    name: "Solana",
    decimals: 9,
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png",
    chain: "solana",
  },
  {
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    issuer: "rcvxE9PS9YBwxtGg1qNeewV6ZB3wGubZq",
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/825.png",
    chain: "xrpl",
  },
  {
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    issuer: "rcEGREd8NmkKRE8GE424sksyt1tJVFZwu",
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/3408.png",
    chain: "xrpl",
  },
  {
    symbol: "SOLO",
    name: "Sologenic",
    decimals: 6,
    issuer: "rsoLo2S1kiGeCcn6hCUXVrCpGMWLrRrLZz",
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/8279.png",
    chain: "xrpl",
  },
  {
    symbol: "CSC",
    name: "CasinoCoin",
    decimals: 6,
    issuer: "rCSCManTZ8ME9EoLrSHHYKW8PPwWMgkwr",
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/2825.png",
    chain: "xrpl",
  },
];

export const DEFAULT_SWAP_PAIRS = [
  { from: "XRP", to: "SOL" },
  { from: "SOL", to: "XRP" },
];

export const XRPL_NATIVE = SUPPORTED_TOKENS.find((t) => t.symbol === "XRP")!;
export const SOL_NATIVE = SUPPORTED_TOKENS.find((t) => t.symbol === "SOL")!;

export function getToken(symbol: string): Token | undefined {
  return SUPPORTED_TOKENS.find((t) => t.symbol === symbol);
}

export function getTokensByChain(chain: "xrpl" | "solana"): Token[] {
  return SUPPORTED_TOKENS.filter((t) => t.chain === chain);
}
