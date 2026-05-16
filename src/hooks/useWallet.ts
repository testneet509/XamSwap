import type { WalletState } from "../types";
import { getBalance } from "../services/xrplClient";

let walletState: WalletState = {
  connected: false,
  address: "",
  chain: "xrpl",
  balance: 0,
  tokens: [],
};

const listeners = new Set<(state: WalletState) => void>();

export function getWalletState(): WalletState {
  return { ...walletState };
}

export function subscribe(fn: (state: WalletState) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  for (const fn of listeners) fn({ ...walletState });
}

export async function setConnected(address: string, chain: "xrpl" | "solana" = "xrpl") {
  const balance = chain === "xrpl" ? await getBalance(address) : 0;
  walletState = { connected: true, address, chain, balance, tokens: [] };
  notify();
}

export function setDisconnected() {
  walletState = { connected: false, address: "", chain: "xrpl", balance: 0, tokens: [] };
  notify();
}

export async function refreshBalance() {
  if (!walletState.connected || !walletState.address) return;
  if (walletState.chain === "xrpl") {
    walletState.balance = await getBalance(walletState.address);
    notify();
  }
}
