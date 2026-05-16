export interface Token {
  symbol: string;
  name: string;
  decimals: number;
  issuer?: string;
  icon: string;
  chain: "xrpl" | "solana";
}

export interface SwapQuote {
  fromToken: Token;
  toToken: Token;
  fromAmount: string;
  toAmount: string;
  rate: number;
  fee: number;
  slippage: number;
  estimatedTime: number;
  route: SwapRoute[];
}

export interface SwapRoute {
  protocol: string;
  pool: string;
  fromToken: string;
  toToken: string;
  portion: number;
}

export interface SwapOrder {
  id: string;
  status: "pending" | "confirming" | "bridging" | "complete" | "failed" | "refunded";
  quote: SwapQuote;
  fromAddress: string;
  toAddress: string;
  refundAddress: string;
  depositTxHash?: string;
  bridgeTxHash?: string;
  withdrawTxHash?: string;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export interface PoolInfo {
  id: string;
  tokenA: Token;
  tokenB: Token;
  tvl: number;
  apr: number;
  volume24h: number;
  fee: number;
}

export interface UserPosition {
  pool: PoolInfo;
  liquidity: string;
  sharePercent: number;
  earnedFees: number;
}

export interface WalletState {
  connected: boolean;
  address: string;
  chain: "xrpl" | "solana";
  balance: number;
  tokens: TokenBalance[];
}

export interface TokenBalance {
  token: Token;
  balance: string;
  valueUsd: number;
}

export interface BridgeStatus {
  supported: boolean;
  chains: string[];
  minAmount: number;
  maxAmount: number;
  estimatedTime: number;
}
