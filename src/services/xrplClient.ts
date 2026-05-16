import { XRPL_CONFIG, CURRENT_NETWORK } from "../config/chains";

type XrplClient = import("xrpl").Client;

let client: XrplClient | null = null;
let connecting = false;

const config = XRPL_CONFIG[CURRENT_NETWORK as keyof typeof XRPL_CONFIG];

export async function getClient(): Promise<XrplClient> {
  if (client?.isConnected()) return client;
  if (connecting) {
    await new Promise((r) => setTimeout(r, 1000));
    return getClient();
  }

  connecting = true;
  try {
    const { Client } = await import("xrpl");
    client = new Client(config.ws);
    await client.connect();
    return client;
  } finally {
    connecting = false;
  }
}

export async function getAccountInfo(address: string) {
  const c = await getClient();
  const info = await c.request({
    command: "account_info",
    account: address,
    ledger_index: "validated",
  });
  return info.result.account_data;
}

export async function getBalance(address: string): Promise<number> {
  try {
    const data = await getAccountInfo(address);
    return Number(data.Balance) / 1e6;
  } catch {
    return 0;
  }
}

export async function getTrustLines(address: string) {
  const c = await getClient();
  const lines = await c.request({
    command: "account_lines",
    account: address,
    ledger_index: "validated",
  });
  return lines.result.lines;
}

export async function getOffers(address: string) {
  const c = await getClient();
  const offers = await c.request({
    command: "account_offers",
    account: address,
    ledger_index: "validated",
  });
  return offers.result.offers;
}

export function getExplorerUrl(type: "account" | "tx", id: string): string {
  return `${config.explorer}/${type === "account" ? "accounts" : "transactions"}/${id}`;
}
