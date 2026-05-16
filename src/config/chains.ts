export const XRPL_CONFIG = {
  mainnet: {
    ws: "wss://xrplcluster.com",
    rpc: "https://xrplcluster.com",
    explorer: "https://livenet.xrpl.org",
    networkId: 0,
  },
  testnet: {
    ws: "wss://s.altnet.rippletest.net:51233",
    rpc: "https://s.altnet.rippletest.net:51234",
    explorer: "https://testnet.xrpl.org",
    networkId: 1,
  },
};

export const SOLANA_CONFIG = {
  mainnet: {
    rpc: "https://api.mainnet-beta.solana.com",
    ws: "wss://api.mainnet-beta.solana.com",
    explorer: "https://solscan.io",
  },
  devnet: {
    rpc: "https://api.devnet.solana.com",
    ws: "wss://api.devnet.solana.com",
    explorer: "https://solscan.io/?cluster=devnet",
  },
};

export const BRIDGE_CONFIG = {
  minXrpAmount: 10,
  maxXrpAmount: 500000,
  minSolAmount: 0.1,
  maxSolAmount: 10000,
  feePercent: 0.3,
  maxSlippage: 0.5,
  estimatedBridgeTimeMs: 120000,
  orderExpiryMs: 3600000,
};

export const CURRENT_NETWORK = "mainnet";
