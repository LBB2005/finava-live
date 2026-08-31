#!/usr/bin/env node
// Independently verify the published hash chains.
//
// Deliberately dependency-free and readable in one sitting. The point of the
// chain is that an outsider can check it without trusting us or having any
// access to our database, and a verifier nobody can read is no better than an
// assertion. Run it on a fresh clone:
//
//   node scripts/verify-chain.mjs days/
//
// Each ledger entry carries prevHash and hash = sha256(canonicalJson(payload) +
// prevHash), chained per collection from a genesis of 64 zeros. If any past day
// were edited, every hash after it would fail to reproduce.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const GENESIS = "0".repeat(64);

/** Key-sorted at every depth, undefined dropped, array order preserved. */
function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const entries = Object.entries(value)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
}

function hashEntry(payload, prevHash) {
  return createHash("sha256").update(canonicalJson(payload)).update(prevHash).digest("hex");
}

const root = process.argv[2] ?? "days";
if (!existsSync(root)) {
  console.error(`No such directory: ${root}`);
  process.exit(1);
}

const days = readdirSync(root).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
if (!days.length) {
  console.log("No published days yet — nothing to verify.");
  process.exit(0);
}

// Replay every collection's chain in trading-day order.
const heads = {};
let checked = 0;
let broken = null;

for (const day of days) {
  const file = join(root, day, "day.json");
  if (!existsSync(file)) continue;
  const data = JSON.parse(readFileSync(file, "utf8"));

  for (const entry of data.decisions ?? []) {
    const { prevHash, hash, ...payload } = entry;
    const expectedPrev = heads.liveDecisions ?? GENESIS;
    if (prevHash !== expectedPrev || hashEntry(payload, prevHash) !== hash) {
      broken ??= { day, collection: "liveDecisions", id: entry.decisionId };
    }
    heads.liveDecisions = hash;
    checked++;
  }

  if (data.snapshot) {
    const { prevHash, hash, ...payload } = data.snapshot;
    const expectedPrev = heads.liveSnapshots ?? GENESIS;
    if (prevHash !== expectedPrev || hashEntry(payload, prevHash) !== hash) {
      broken ??= { day, collection: "liveSnapshots", id: day };
    }
    heads.liveSnapshots = hash;
    checked++;
  }

  // The last day's published heads must match what we recomputed. This is the
  // check that catches an entry deleted from the record entirely, which a
  // link-by-link walk on its own would not notice.
  if (day === days.at(-1) && data.chainHeads) {
    for (const [collection, head] of Object.entries(data.chainHeads)) {
      if (heads[collection] && heads[collection] !== head) {
        broken ??= { day, collection, id: "published head does not match recomputed chain" };
      }
    }
  }
}

if (broken) {
  console.error(
    `CHAIN BROKEN at ${broken.day} → ${broken.collection} (${broken.id}).\n` +
      `An entry was edited, reordered or removed after publication.`
  );
  process.exit(1);
}

console.log(`Chain intact: ${checked} entries across ${days.length} day(s).`);
for (const [c, h] of Object.entries(heads)) console.log(`  ${c}: ${h}`);
