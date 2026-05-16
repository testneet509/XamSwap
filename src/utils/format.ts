export function formatAmount(amount: number, decimals = 6): string {
  if (amount === 0) return "0";
  if (amount < 0.000001) return "<0.000001";
  return amount.toFixed(decimals).replace(/\.?0+$/, "");
}

export function formatUsd(value: number): string {
  if (value < 0.01) return "<$0.01";
  return "$" + value.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function shortenAddress(address: string, chars = 6): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function dropsToXrp(drops: string | number): number {
  return Number(drops) / 1e6;
}

export function xrpToDrops(xrp: number): string {
  return Math.floor(xrp * 1e6).toString();
}

export function lamportsToSol(lamports: string | number): number {
  return Number(lamports) / 1e9;
}

export function solToLamports(sol: number): string {
  return Math.floor(sol * 1e9).toString();
}

export function timeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export function isValidXrplAddress(address: string): boolean {
  return /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/.test(address);
}

export function isValidSolanaAddress(address: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
}
