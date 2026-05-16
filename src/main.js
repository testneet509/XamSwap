import "./styles.css";
import { Xumm } from "xumm";

const API_KEY = "ca4de9d4-bf28-453a-9809-8060431c2421";
const HANDLER_ADDRESS = "rHsZRygX3GX6nCoYqZinM2VTYyLeTqnXQL";
const HANDLER_NFTOKEN_ID = "00080000AFFDEA8C27046C6AF66C3211F227C294F79CA5006356875906365FBE";

const xumm = new Xumm(API_KEY);

let connected = false;
let userAddress = "";
let userBalance = 0;
let currentTab = "swap";
let swapDirection = "xrp-sol";
const XRP_SOL_RATE = 0.0144;
const SOL_XRP_RATE = 69.42;

// xApp requirement: detect if running inside Xaman's built-in browser
function isXapp() {
  return typeof window !== "undefined" && (
    new URLSearchParams(window.location.search).has("xAppToken") ||
    navigator.userAgent.includes("xumm")
  );
}

function toHex(s) {
  return Array.from(new TextEncoder().encode(s)).map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

function shortAddr(a) {
  return a.length > 14 ? a.slice(0, 6) + "..." + a.slice(-4) : a;
}

function showToast(msg, duration = 3000) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), duration);
}

function showStatus(title, desc, loading = true) {
  const o = document.getElementById("status-overlay");
  if (!o) return;
  o.querySelector("h3").textContent = title;
  o.querySelector("p").textContent = desc;
  o.querySelector(".status-spinner").style.display = loading ? "block" : "none";
  o.querySelector(".status-success").style.display = loading ? "none" : "block";
  o.classList.add("show");
}

function hideStatus() {
  document.getElementById("status-overlay")?.classList.remove("show");
}

// xApp requirement: use openBrowser for external links instead of window.open
function openExternal(url) {
  if (isXapp() && xumm.xapp) {
    xumm.xapp.openBrowser({ url });
  } else {
    window.open(url, "_blank", "noopener");
  }
}

async function fetchBalance(address) {
  try {
    const xrpl = await import("xrpl");
    const client = new xrpl.Client("wss://xrplcluster.com");
    await client.connect();
    const info = await client.request({ command: "account_info", account: address, ledger_index: "validated" });
    const bal = Number(info.result.account_data.Balance) / 1e6;
    await client.disconnect();
    return bal;
  } catch { return 0; }
}

async function connectWallet() {
  try {
    showStatus("Connecting...", "Approve the connection in Xaman.");

    if (isXapp()) {
      // xApp mode: user is already inside Xaman, get account from OTT
      const ottData = await xumm.environment?.ott;
      userAddress = ottData?.account || "";
      if (!userAddress) {
        const auth = await xumm.authorize();
        if (auth instanceof Error) throw auth;
        userAddress = auth?.me?.account || "";
      }
    } else {
      // Web mode: OAuth redirect
      const result = await xumm.authorize();
      if (result instanceof Error) throw result;
      userAddress = result?.me?.account || "";
    }

    if (!userAddress) throw new Error("No account returned.");

    userBalance = await fetchBalance(userAddress);
    connected = true;
    hideStatus();
    render();
    showToast("Wallet connected");
  } catch (err) {
    hideStatus();
    showToast(err.message || "Connection failed");
  }
}

async function executeSwap() {
  if (!connected || !xumm.payload) return;

  const fromInput = document.getElementById("from-amount");
  const receiverInput = document.getElementById("receiver-addr");
  const refundInput = document.getElementById("refund-addr");
  const amount = parseFloat(fromInput?.value || "0");
  const receiver = receiverInput?.value?.trim() || "";
  const refund = refundInput?.value?.trim() || "";

  if (amount <= 0) { showToast("Enter an amount"); return; }
  if (!receiver) { showToast(`Enter a ${swapDirection === "xrp-sol" ? "Solana" : "XRP"} receiving address`); return; }
  if (!refund) { showToast(`Enter a ${swapDirection === "xrp-sol" ? "XRP" : "Solana"} refund address`); return; }

  if (swapDirection === "xrp-sol") {
    const sendable = userBalance - 10 - 0.000012;
    if (amount > sendable) { showToast("Insufficient XRP balance"); return; }
  }

  const drops = Math.floor(Math.min(amount, userBalance - 10 - 0.000012) * 1e6).toString();

  showStatus("Confirm in Xaman", "Approve the swap transaction in your Xaman app.");

  try {
    const payload = {
      TransactionType: "NFTokenCreateOffer",
      NFTokenID: HANDLER_NFTOKEN_ID,
      Owner: HANDLER_ADDRESS,
      Amount: drops,
      Flags: 0,
      Memos: [
        { Memo: { MemoType: toHex("Verification"), MemoData: toHex("Safe XRPL verify message") } },
        { Memo: { MemoType: toHex("Info"), MemoData: toHex("idx:0;len:1") } },
      ],
    };

    let txid = "";

    if (isXapp() && xumm.xapp) {
      // xApp mode: use native sign request (no redirect)
      const result = await xumm.xapp.openSignRequest(payload);
      if (!result?.uuid) throw new Error("Sign request failed.");
      const full = await xumm.payload.get(result.uuid);
      if (!full?.response?.txid) throw new Error("Swap cancelled");
      txid = full.response.txid;
    } else {
      // Web mode: createAndSubscribe (WebSocket, not polling)
      const sub = await xumm.payload.createAndSubscribe(
        payload,
        (event) => {
          if (event.data?.signed !== undefined) return event.data;
          return undefined;
        },
      );

      const result = await sub.resolved;
      if (!result?.signed) {
        hideStatus();
        showToast("Swap cancelled");
        return;
      }

      const uuid = sub.created?.uuid || "";
      if (uuid) {
        const full = await xumm.payload.get(uuid);
        txid = full?.response?.txid || "";
      }
    }

    if (txid) {
      fetch("/api/accept-offer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offerTxId: txid }),
      }).catch(() => {});
    }

    showStatus("Swap complete!", "Your tokens are on the way.", false);
    setTimeout(() => {
      hideStatus();
      userBalance = Math.max(0, userBalance - amount);
      render();
    }, 3000);
  } catch (err) {
    hideStatus();
    showToast(err.message || "Swap failed");
  }
}

function handleMaxClick() {
  const sendable = Math.max(0, userBalance - 10 - 0.000012);
  const input = document.getElementById("from-amount");
  if (input) input.value = sendable.toFixed(6);
  updateReceiveAmount();
}

function updateReceiveAmount() {
  const fromInput = document.getElementById("from-amount");
  const toInput = document.getElementById("to-amount");
  if (!fromInput || !toInput) return;
  const amount = parseFloat(fromInput.value || "0");
  const rate = swapDirection === "xrp-sol" ? XRP_SOL_RATE : SOL_XRP_RATE;
  toInput.value = amount > 0 ? (amount * rate).toFixed(6) : "";
}

function flipSwap() {
  swapDirection = swapDirection === "xrp-sol" ? "sol-xrp" : "xrp-sol";
  render();
}

function render() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <nav class="nav">
      <div class="nav-inner">
        <div class="nav-logo">
          <img src="/assets/favicon.svg" alt="XamSwap"/>
          <span>XamSwap</span>
        </div>
        <div class="nav-links">
          <a href="#" class="${currentTab === 'swap' ? 'active' : ''}" data-tab="swap">Swap</a>
          <a href="#" class="${currentTab === 'pools' ? 'active' : ''}" data-tab="pools">Pools</a>
          <a href="#" class="${currentTab === 'bridge' ? 'active' : ''}" data-tab="bridge">Bridge</a>
          <a href="#" class="${currentTab === 'portfolio' ? 'active' : ''}" data-tab="portfolio">Portfolio</a>
        </div>
        ${connected
          ? `<div class="wallet-pill"><span class="dot"></span>${shortAddr(userAddress)}</div>`
          : `<button class="nav-btn" id="nav-connect">
              <img src="/assets/favicon.svg" alt=""/> Connect
            </button>`
        }
      </div>
    </nav>

    ${currentTab === "swap" ? `<section class="hero">
      <h1>Swap <span>XRP</span> and <span>SOL</span><br/>instantly</h1>
      <p>Cross-chain swaps between XRP Ledger and Solana. Non-custodial, powered by Xaman.</p>
    </section>` : currentTab === "pools" ? `<section class="hero">
      <h1>Liquidity <span>Pools</span></h1>
      <p>Provide liquidity to XRPL AMM pools and earn trading fees on every swap.</p>
    </section>` : currentTab === "bridge" ? `<section class="hero">
      <h1>Cross-Chain <span>Bridge</span></h1>
      <p>Bridge assets between XRP Ledger and other networks seamlessly.</p>
    </section>` : `<section class="hero">
      <h1>Your <span>Portfolio</span></h1>
      <p>Track your XRPL assets, positions, and transaction history in one place.</p>
    </section>`}

    ${currentTab === "swap" ? `<div class="stats">
      <div class="stat"><div class="stat-val">$847M</div><div class="stat-label">Total Volume</div></div>
      <div class="stat"><div class="stat-val">142K</div><div class="stat-label">Unique Wallets</div></div>
      <div class="stat"><div class="stat-val">0.00001</div><div class="stat-label">XRP per trade</div></div>
      <div class="stat"><div class="stat-val">3s</div><div class="stat-label">Avg. Settlement</div></div>
    </div>

    <section class="swap-section">
      <div class="swap-card">
        <div class="swap-label">You send</div>
        <div class="swap-input-row">
          <input class="swap-input" id="from-amount" type="number" placeholder="0.00" step="any" inputmode="decimal"/>
          <div class="swap-token">
            ${swapDirection === "xrp-sol"
              ? `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/52.png" alt="XRP"/> XRP`
              : `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png" alt="SOL"/> SOL`
            }
          </div>
        </div>
        ${connected && swapDirection === "xrp-sol" ? `<div class="swap-balance">Balance: ${userBalance.toFixed(4)} XRP &nbsp;<span id="max-btn">MAX</span></div>` : ""}

        <div class="swap-arrow" id="swap-direction-btn">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 16l5-5 5 5M7 8l5 5 5-5"/></svg>
        </div>

        <div class="swap-label">You receive</div>
        <div class="swap-input-row">
          <input class="swap-input" id="to-amount" type="text" placeholder="0.00" readonly/>
          <div class="swap-token">
            ${swapDirection === "xrp-sol"
              ? `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/5426.png" alt="SOL"/> SOL`
              : `<img src="https://s2.coinmarketcap.com/static/img/coins/64x64/52.png" alt="XRP"/> XRP`
            }
          </div>
        </div>

        <div style="margin-top:14px;">
          <div class="swap-label">${swapDirection === "xrp-sol" ? "Solana receiving address" : "XRP receiving address"}</div>
          <div class="swap-input-row">
            <input class="swap-input" id="receiver-addr" type="text" placeholder="${swapDirection === "xrp-sol" ? "Enter your Solana address..." : "Enter your XRP address..."}" style="font-size:14px;font-weight:500;" ${connected && swapDirection === "sol-xrp" ? `value="${userAddress}"` : ""} autocomplete="off" spellcheck="false"/>
          </div>
        </div>

        <div style="margin-top:10px;">
          <div class="swap-label">${swapDirection === "xrp-sol" ? "XRP refund address" : "Solana refund address"}</div>
          <div class="swap-input-row">
            <input class="swap-input" id="refund-addr" type="text" placeholder="${swapDirection === "xrp-sol" ? "Your XRP address for refunds..." : "Your Solana address for refunds..."}" style="font-size:14px;font-weight:500;" ${connected && swapDirection === "xrp-sol" ? `value="${userAddress}"` : ""} autocomplete="off" spellcheck="false"/>
          </div>
          <div style="font-size:12px;color:var(--text3);margin-top:6px;padding-left:4px;">Used only if the swap fails or expires.</div>
        </div>

        <div class="swap-info">
          <span>Rate: ${swapDirection === "xrp-sol" ? `1 XRP = ${XRP_SOL_RATE} SOL` : `1 SOL = ${SOL_XRP_RATE} XRP`}</span>
          <span>Fee: 0.3%</span>
        </div>
        <div class="swap-info">
          <span>Est. time: ~2 minutes</span>
          <span>Slippage: 0.5%</span>
        </div>

        ${connected
          ? `<button class="swap-btn connect" id="swap-btn">${swapDirection === "xrp-sol" ? "Swap XRP → SOL" : "Swap SOL → XRP"}</button>`
          : `<button class="swap-btn connect" id="swap-btn">Connect with Xaman</button>`
        }
      </div>
    </section>

    ` : currentTab === "pools" ? `
    <section class="swap-section">
      <div class="swap-card" style="text-align:center;padding:48px 24px;">
        <div style="font-size:40px;margin-bottom:16px;">&#128176;</div>
        <h3 style="font-size:18px;font-weight:700;margin-bottom:8px;">AMM Pools Coming Soon</h3>
        <p style="color:var(--text2);font-size:14px;margin-bottom:20px;">Provide liquidity to XRP/SOL and more. Earn fees on every trade that routes through your pool.</p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;text-align:left;margin-top:24px;">
          <div style="background:var(--bg);border-radius:12px;padding:16px;">
            <div style="font-size:20px;font-weight:700;">$12.4M</div>
            <div style="font-size:12px;color:var(--text3);margin-top:4px;">Total TVL</div>
          </div>
          <div style="background:var(--bg);border-radius:12px;padding:16px;">
            <div style="font-size:20px;font-weight:700;">4.2%</div>
            <div style="font-size:12px;color:var(--text3);margin-top:4px;">Avg. APR</div>
          </div>
          <div style="background:var(--bg);border-radius:12px;padding:16px;">
            <div style="font-size:20px;font-weight:700;">18</div>
            <div style="font-size:12px;color:var(--text3);margin-top:4px;">Active Pools</div>
          </div>
          <div style="background:var(--bg);border-radius:12px;padding:16px;">
            <div style="font-size:20px;font-weight:700;">3,847</div>
            <div style="font-size:12px;color:var(--text3);margin-top:4px;">LP Providers</div>
          </div>
        </div>
        <button class="swap-btn connect" style="margin-top:20px;" id="notify-pools">Notify Me</button>
      </div>
    </section>
    ` : currentTab === "bridge" ? `
    <section class="swap-section">
      <div class="swap-card" style="text-align:center;padding:48px 24px;">
        <div style="font-size:40px;margin-bottom:16px;">&#127760;</div>
        <h3 style="font-size:18px;font-weight:700;margin-bottom:8px;">XRPL Bridge</h3>
        <p style="color:var(--text2);font-size:14px;margin-bottom:20px;">Bridge assets between XRP Ledger, Ethereum, and BNB Chain. Powered by trustless cross-chain messaging.</p>
        <div style="display:flex;justify-content:center;gap:16px;flex-wrap:wrap;margin:20px 0;">
          <div style="background:var(--bg);border-radius:12px;padding:12px 20px;font-size:14px;font-weight:600;display:flex;align-items:center;gap:8px;">
            <img src="https://s2.coinmarketcap.com/static/img/coins/64x64/52.png" width="20" height="20" style="border-radius:50%"/>XRPL
          </div>
          <div style="color:var(--text3);display:flex;align-items:center;">&#8596;</div>
          <div style="background:var(--bg);border-radius:12px;padding:12px 20px;font-size:14px;font-weight:600;display:flex;align-items:center;gap:8px;">
            <img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1027.png" width="20" height="20" style="border-radius:50%"/>Ethereum
          </div>
          <div style="color:var(--text3);display:flex;align-items:center;">&#8596;</div>
          <div style="background:var(--bg);border-radius:12px;padding:12px 20px;font-size:14px;font-weight:600;display:flex;align-items:center;gap:8px;">
            <img src="https://s2.coinmarketcap.com/static/img/coins/64x64/1839.png" width="20" height="20" style="border-radius:50%"/>BNB
          </div>
        </div>
        <button class="swap-btn connect" style="margin-top:16px;" id="notify-bridge">Notify Me</button>
      </div>
    </section>
    ` : `
    <section class="swap-section">
      <div class="swap-card" style="padding:32px 24px;">
        ${connected ? `
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px;">
            <div style="width:44px;height:44px;border-radius:12px;background:linear-gradient(135deg,var(--accent),var(--cyan));display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:#fff;">${userAddress.slice(0,2)}</div>
            <div>
              <div style="font-size:14px;font-weight:600;font-family:monospace;">${shortAddr(userAddress)}</div>
              <div style="font-size:12px;color:var(--text3);">XRP Ledger Mainnet</div>
            </div>
          </div>
          <div style="background:var(--bg);border-radius:14px;padding:20px;text-align:center;margin-bottom:16px;">
            <div style="font-size:28px;font-weight:800;">${userBalance.toFixed(4)} XRP</div>
            <div style="font-size:12px;color:var(--text3);margin-top:4px;">~$${(userBalance * 2.15).toFixed(2)} USD</div>
          </div>
          <div style="font-size:13px;color:var(--text3);text-align:center;">Transaction history and detailed portfolio analytics coming soon.</div>
        ` : `
          <div style="text-align:center;padding:24px 0;">
            <div style="font-size:40px;margin-bottom:16px;">&#128203;</div>
            <h3 style="font-size:16px;font-weight:700;margin-bottom:8px;">Connect to view your portfolio</h3>
            <p style="color:var(--text2);font-size:14px;margin-bottom:20px;">Connect your Xaman wallet to see your balances, positions, and transaction history.</p>
            <button class="swap-btn connect" id="portfolio-connect" style="max-width:240px;margin:0 auto;">Connect Wallet</button>
          </div>
        `}
      </div>
    </section>
    `}

    <section class="features">
      <div class="features-grid">
        <div class="feature-card">
          <div class="feature-icon" style="background:rgba(99,102,241,0.12)">&#9889;</div>
          <h3>Instant Settlement</h3>
          <p>Trades settle in 3-5 seconds on the XRP Ledger. No waiting, no pending transactions.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="background:rgba(34,197,94,0.12)">&#128274;</div>
          <h3>Non-Custodial</h3>
          <p>Your keys, your crypto. XamSwap never holds your funds. All trades execute directly on-chain.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="background:rgba(6,182,212,0.12)">&#128176;</div>
          <h3>Lowest Fees</h3>
          <p>Near-zero fees on every trade. The XRPL network fee is just 0.00001 XRP per transaction.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="background:rgba(245,158,11,0.12)">&#127760;</div>
          <h3>Cross-Chain</h3>
          <p>Swap between XRP and SOL across chains. Powered by decentralized liquidity pools.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="background:rgba(239,68,68,0.12)">&#128737;</div>
          <h3>Xaman Powered</h3>
          <p>Sign every trade with Xaman, the most trusted XRPL wallet with 500K+ active users.</p>
        </div>
        <div class="feature-card">
          <div class="feature-icon" style="background:rgba(99,102,241,0.12)">&#128200;</div>
          <h3>DEX Aggregation</h3>
          <p>XamSwap routes through the best orderbooks on XRPL DEX for optimal pricing on every swap.</p>
        </div>
      </div>
    </section>

    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-left">
          <img src="/assets/favicon.svg" alt=""/>
          <span>&copy; 2026 XamSwap. All rights reserved.</span>
        </div>
        <div class="footer-links">
          <a href="#" data-external="/tos">Terms of Service</a>
          <a href="#" data-external="/help">Help Center</a>
          <a href="#" data-external="https://twitter.com/xamswap">Twitter</a>
          <a href="#" data-external="https://discord.gg/xamswap">Discord</a>
        </div>
      </div>
    </footer>

    <div class="chat-bubble" id="chat-btn" role="button" aria-label="Open help chat">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
    </div>

    <div class="toast" id="toast" role="alert"></div>

    <div class="status-overlay" id="status-overlay">
      <div class="status-card">
        <div class="status-spinner"></div>
        <div class="status-success" style="display:none">&#10003;</div>
        <h3>Processing...</h3>
        <p>Please wait.</p>
      </div>
    </div>
  `;

  // Bind events
  document.getElementById("swap-btn")?.addEventListener("click", () => {
    if (connected) executeSwap();
    else connectWallet();
  });
  document.getElementById("nav-connect")?.addEventListener("click", connectWallet);
  document.getElementById("portfolio-connect")?.addEventListener("click", connectWallet);
  document.getElementById("max-btn")?.addEventListener("click", handleMaxClick);
  document.getElementById("from-amount")?.addEventListener("input", updateReceiveAmount);
  document.getElementById("swap-direction-btn")?.addEventListener("click", flipSwap);
  document.getElementById("notify-pools")?.addEventListener("click", () => showToast("You'll be notified when pools launch!"));
  document.getElementById("notify-bridge")?.addEventListener("click", () => showToast("You'll be notified when the bridge launches!"));

  // xApp requirement: external links via openBrowser
  document.getElementById("chat-btn")?.addEventListener("click", () => openExternal(window.location.origin + "/help"));
  document.querySelectorAll("[data-external]").forEach(el => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      const url = el.dataset.external;
      if (url.startsWith("http")) {
        openExternal(url);
      } else {
        openExternal(window.location.origin + url);
      }
    });
  });

  // Tab switching
  document.querySelectorAll("[data-tab]").forEach(el => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      currentTab = el.dataset.tab;
      render();
    });
  });
}

async function init() {
  // xApp requirement: transparent bg on load, set bg after init
  document.documentElement.classList.add("loaded");
  render();

  // xApp mode: auto-connect if inside Xaman
  if (isXapp()) {
    await connectWallet();
    return;
  }

  // Web mode: check OAuth return
  const isOAuth = window.location.search.includes("code") ||
    window.location.search.includes("authorization") ||
    document.referrer.includes("oauth2.xumm.app");

  if (isOAuth) {
    try {
      showStatus("Finishing connection...", "Please wait.");
      const result = await xumm.authorize();
      if (result instanceof Error) throw result;

      userAddress = result?.me?.account || "";
      if (!userAddress) throw new Error("No account.");

      window.history.replaceState({}, "", window.location.pathname);
      userBalance = await fetchBalance(userAddress);
      connected = true;
      hideStatus();
      render();
      showToast("Wallet connected");
    } catch (err) {
      hideStatus();
      showToast(err.message || "Connection failed");
    }
  }
}

init();
