import type { SwapOrder, SwapQuote } from "../types";
import { BRIDGE_CONFIG } from "../config/chains";

const orders = new Map<string, SwapOrder>();

export function createOrder(
  quote: SwapQuote,
  fromAddress: string,
  toAddress: string,
  refundAddress: string,
): SwapOrder {
  const id = crypto.randomUUID();
  const now = Date.now();

  const order: SwapOrder = {
    id,
    status: "pending",
    quote,
    fromAddress,
    toAddress,
    refundAddress,
    createdAt: now,
    updatedAt: now,
    expiresAt: now + BRIDGE_CONFIG.orderExpiryMs,
  };

  orders.set(id, order);
  return order;
}

export function getOrder(id: string): SwapOrder | undefined {
  return orders.get(id);
}

export function updateOrderStatus(
  id: string,
  status: SwapOrder["status"],
  txHash?: string,
): SwapOrder | undefined {
  const order = orders.get(id);
  if (!order) return undefined;

  order.status = status;
  order.updatedAt = Date.now();

  if (status === "confirming" && txHash) {
    order.depositTxHash = txHash;
  } else if (status === "bridging" && txHash) {
    order.bridgeTxHash = txHash;
  } else if (status === "complete" && txHash) {
    order.withdrawTxHash = txHash;
  }

  return order;
}

export function getRecentOrders(address: string, limit = 10): SwapOrder[] {
  return Array.from(orders.values())
    .filter((o) => o.fromAddress === address || o.toAddress === address)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit);
}

export function cleanupExpiredOrders(): number {
  const now = Date.now();
  let cleaned = 0;
  for (const [id, order] of orders) {
    if (order.status === "pending" && order.expiresAt < now) {
      order.status = "failed";
      order.updatedAt = now;
      cleaned++;
    }
  }
  return cleaned;
}
