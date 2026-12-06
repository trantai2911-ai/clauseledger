#!/usr/bin/env node
/**
 * ClauseLedger On-Chain Verifier & AI Agent CLI (Zero Dependencies)
 * Queries the live ClauseLedger realm on Gno.land Onyx Testnet via Tendermint2 ABCI JSON-RPC.
 *
 * Usage:
 *   node scripts/agent-audit.mjs stats
 *   node scripts/agent-audit.mjs agreement CL-0001
 *   node scripts/agent-audit.mjs preview "Vendor accepts unlimited liability and net 90 payment."
 *   node scripts/agent-audit.mjs render ""
 */

import crypto from 'node:crypto';

const RPC_URL = process.env.GNO_RPC || 'https://rpc.onyx.testnets.gno.land:443';
const REALM_PATH = process.env.CLAUSELEDGER_REALM || 'gno.land/r/g1jnhmghp5g4dj90ru2wzuvd7jcgydfsfptr5805/clauseledger';

async function abciQuery(path, data) {
  const hexData = '0x' + Buffer.from(data, 'utf8').toString('hex');
  const url = `${RPC_URL}/abci_query?path=${encodeURIComponent('"' + path + '"')}&data=${hexData}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const json = await res.json();
  const resp = json?.result?.response;
  if (!resp) throw new Error('Unexpected RPC response shape');
  if (resp.ResponseBase?.Error) {
    throw new Error(`ABCI Error: ${JSON.stringify(resp.ResponseBase.Error)}`);
  }
  const b64 = resp.ResponseBase?.Data;
  if (!b64) return '';
  return Buffer.from(b64, 'base64').toString('utf8');
}

async function qrender(subpath = '') {
  const query = subpath ? `${REALM_PATH}:${subpath}` : REALM_PATH;
  return await abciQuery('vm/qrender', query);
}

async function qeval(expr) {
  return await abciQuery('vm/qeval', `${REALM_PATH}.${expr}`);
}

function sha256Hex(text) {
  return crypto.createHash('sha256').update(text.trim(), 'utf8').digest('hex');
}

const [, , cmd = 'stats', arg = ''] = process.argv;

try {
  if (cmd === 'stats') {
    const raw = await qrender('stats.json');
    console.log(JSON.stringify(JSON.parse(raw), null, 2));
  } else if (cmd === 'agreement') {
    if (!arg) throw new Error('Pass agreement ID, e.g. CL-0001');
    const raw = await qrender(`json/${arg}`);
    const parsed = JSON.parse(raw);
    console.log(JSON.stringify(parsed, null, 2));
  } else if (cmd === 'preview') {
    if (!arg) throw new Error('Pass clause text to audit on-chain');
    const escaped = arg.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const evalOut = await qeval(`AuditPreviewJSON("${escaped}")`);
    const localDigest = sha256Hex(arg);
    console.log('On-chain vm/qeval output:\n', evalOut);
    console.log('Local SHA-256 cross-check:', localDigest);
    console.log('Digest match:', evalOut.includes(localDigest));
  } else if (cmd === 'render') {
    console.log(await qrender(arg));
  } else {
    console.error('Unknown command. Use: stats | agreement <ID> | preview "<clause>" | render "<subpath>"');
    process.exit(1);
  }
} catch (err) {
  console.error('ClauseLedger CLI error:', err.message);
  process.exit(1);
}
