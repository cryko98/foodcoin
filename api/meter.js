'use strict';
/*
 * GET /api/meter — one shared, cached reading for every visitor.
 *
 *  settled  : donate.gg receipts settled to Feeding America for $FOOD  -> the ONLY input to the meal count
 *  pending  : creator vault + donation account balances on Solana       -> shown, never counted
 *
 * Failures are isolated: if the chain is down the settled total still publishes, and vice versa.
 * A refresh that is partial, inconsistent, or would rewrite already-counted history is rejected and the
 * last good reading stays published (marked stale once it ages).
 *
 * Env (all optional):
 *   SOLANA_RPC_URLS   comma-separated RPC URLs, primary first (server-side only; never sent to clients)
 *   DONATE_API_KEY    donate.gg API key for a higher rate limit
 */
const core = require('./_lib/meter-core');
const snapshot = require('./_data/settled-snapshot.json');

// Pre-launch is detected, not configured: while the mint doesn't exist on-chain the meter answers with
// zeros, and it goes live by itself once the coin launches.
const PRELAUNCH_TTL = 30 * 1000;

const SETTLED_TTL = 5 * 60 * 1000; // re-read receipts at most every 5 minutes per instance
const CHAIN_TTL = 2 * 60 * 1000;
const STALE_AFTER = 20 * 60 * 1000;

const RPC_URLS = (process.env.SOLANA_RPC_URLS || 'https://api.mainnet-beta.solana.com,https://solana-rpc.publicnode.com')
  .split(',').map(s => s.trim()).filter(Boolean);
const rpc = core.makeRpc(fetch, RPC_URLS);

// committed history starts from the bundled, validated public snapshot
const state = {
  committed: core.ledgerFromJson(snapshot.receipts),
  settled: null, settledAt: 0, settledSource: 'snapshot', settledError: null,
  chain: null, chainAt: 0, chainError: null, lastSlot: 0, weights: new Map(),
  inflight: null, backoffUntil: 0, failures: 0
};
state.settled = core.summarize(state.committed);
state.settledAt = Date.parse(snapshot.generatedAt) || 0;

async function refreshSettled() {
  try {
    const receipts = await core.fetchAllReceipts(fetch, { apiKey: process.env.DONATE_API_KEY });
    const { ledger } = core.buildLedger(receipts, { committed: state.committed });
    // "persist" before publishing: the new ledger becomes the committed history for this instance
    state.committed = ledger;
    state.settled = core.summarize(ledger);
    state.settledAt = Date.now();
    state.settledSource = 'live';
    state.settledError = null;
    return true;
  } catch (e) {
    state.settledError = e instanceof core.RefreshRejected ? 'rejected' : 'unavailable';
    console.error('[meter] settled refresh failed:', e.message);
    return false;
  }
}

async function refreshChain() {
  try {
    const c = await core.readChain(rpc, { minContextSlot: state.lastSlot });
    if (c.slot < state.lastSlot) throw new Error('older snapshot');
    if (c.donation) { // verify who the on-chain donation config pays (cached per config)
      const hex = c.donation.configHex;
      try { if (!state.weights.has(hex)) state.weights.set(hex, await core.charityWeight(fetch, hex)); }
      catch (e) { console.error('[meter] config lookup failed:', e.message); }
      c.feedingAmericaWeight = state.weights.has(hex) ? state.weights.get(hex) : null;
    }
    state.lastSlot = c.slot;
    state.chain = c;
    state.chainAt = Date.now();
    state.chainError = null;
    return true;
  } catch (e) {
    state.chainError = 'unavailable';
    console.error('[meter] chain refresh failed:', String(e.message).replace(/https?:\/\/\S+/g, '[redacted]'));
    return false;
  }
}

const isPrelaunch = () => !!state.chain && !state.chain.launched && state.settled.receipts === 0;

async function refresh() {
  if (state.inflight) return state.inflight;            // concurrent requests share one refresh
  if (Date.now() < state.backoffUntil) return;
  const now = Date.now();
  const jobs = [];
  if (!isPrelaunch() && (now - state.settledAt > SETTLED_TTL || state.settledSource === 'snapshot')) jobs.push(refreshSettled());
  if (now - state.chainAt > (isPrelaunch() ? PRELAUNCH_TTL : CHAIN_TTL)) jobs.push(refreshChain());
  if (!jobs.length) return;
  state.inflight = Promise.allSettled(jobs).then(results => {
    const ok = results.every(r => r.status === 'fulfilled' && r.value);
    state.failures = ok ? 0 : Math.min(state.failures + 1, 6);
    state.backoffUntil = ok ? 0 : Date.now() + 2 ** state.failures * 1000;
  }).finally(() => { state.inflight = null; });
  return state.inflight;
}

function prelaunchPayload() {
  const at = new Date().toISOString();
  return {
    version: 2,
    prelaunch: true,
    mint: core.EXPECTED.mint,
    generatedAt: at,
    settled: { ...core.summarize(new Map()), fetchedAt: at, source: 'prelaunch', stale: false, error: null },
    pending: { launched: false, slot: state.chain.slot, locked: false, shareBps: 0, creatorVaultLamports: '0', ammVaultLamports: '0', donation: null, accounts: null, fetchedAt: at, stale: false, error: null },
    errors: { settled: null, chain: null }
  };
}

function payload() {
  if (isPrelaunch()) return prelaunchPayload();
  const now = Date.now();
  return {
    version: 2,
    mint: core.EXPECTED.mint,
    generatedAt: new Date(now).toISOString(),
    settled: state.settled && {
      ...state.settled,
      fetchedAt: state.settledAt ? new Date(state.settledAt).toISOString() : null,
      source: state.settledSource,
      stale: now - state.settledAt > STALE_AFTER,
      error: state.settledError
    },
    pending: state.chain && {
      ...state.chain,
      fetchedAt: new Date(state.chainAt).toISOString(),
      stale: now - state.chainAt > STALE_AFTER,
      error: state.chainError
    },
    errors: { settled: state.settledError, chain: state.chain ? state.chainError : (state.chainError || 'unavailable') }
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405; res.setHeader('Allow', 'GET, HEAD'); return res.end();
  }
  try { await refresh(); } catch (e) { console.error('[meter] refresh crashed:', e.message); }
  const body = JSON.stringify(payload());
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', isPrelaunch() ? 'public, max-age=30, s-maxage=60' : 'public, max-age=240, s-maxage=300, stale-while-revalidate=900');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(req.method === 'HEAD' ? undefined : body);
};
module.exports._state = state; // for tests
