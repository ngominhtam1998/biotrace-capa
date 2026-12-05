/**
 * BioTrace CAPA — Deterministic MedTech / Pharma Regulatory Engine
 * Shared 1:1 between Atlassian Forge nodejs22.x backend and zero-dep Custom UI / GitHub Pages sandbox.
 * Zero external runtime dependencies. Pure FIPS 180-4 SHA-256.
 */

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

const SHA256_INIT = new Uint32Array([
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
]);

const GENESIS_HASH = '0'.repeat(64);

/**
 * Pure JavaScript FIPS 180-4 SHA-256 returning lowercase 64-char hex digest.
 * Identical synchronous output in Node.js 22+ and all browsers (including offline/non-TLS).
 */
export function sha256Hex(input) {
  const bytes = new TextEncoder().encode(String(input));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const h = new Uint32Array(SHA256_INIT);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  let out = '';
  for (let i = 0; i < 8; i += 1) {
    out += h[i].toString(16).padStart(8, '0');
  }
  return out;
}

/**
 * Deterministic canonical JSON serialization with sorted keys for cryptographic hashing.
 */
export function canonicalize(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalize).join(',') + ']';
  }
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonicalize(value[k])).join(',') + '}';
}

/**
 * Canonical CAPA controlled record payload bound into 21 CFR Part 11 signatures.
 */
export function computeRecordDigest(capa) {
  const controlledSnapshot = {
    capaKey: capa.key,
    title: capa.title,
    deviceFamily: capa.deviceFamily,
    fdaClass: capa.fdaClass,
    rootCauseSummary: capa.rootCauseSummary,
    correctiveActionPlan: capa.correctiveActionPlan,
    sopReferencedVersion: capa.sopReferencedVersion || null,
    affectedLots: (capa.affectedLots || []).slice().sort(),
    voeStatus: capa.voeStatus || 'MISSING'
  };
  return sha256Hex(canonicalize(controlledSnapshot));
}

/**
 * Create a cryptographically chained 21 CFR Part 11 E-Signature entry.
 */
export function createPart11SignatureEntry({
  sequence,
  meaningOfSignature,
  signerId,
  signerName,
  signerRole,
  signedAtUtc,
  recordDigest,
  prevHash = GENESIS_HASH
}) {
  const payload = {
    sequence,
    meaningOfSignature,
    signerId,
    signerName,
    signerRole,
    signedAtUtc,
    recordDigest,
    prevHash
  };
  const entryHash = sha256Hex(canonicalize(payload));
  return { ...payload, entryHash };
}

/**
 * Build a valid hash-chained 21 CFR Part 11 ledger from an ordered array of unsigned step inputs.
 */
export function buildPart11Ledger(capa, steps) {
  const recordDigest = computeRecordDigest(capa);
  const ledger = [];
  let prevHash = GENESIS_HASH;
  steps.forEach((step, idx) => {
    const entry = createPart11SignatureEntry({
      sequence: idx + 1,
      meaningOfSignature: step.meaningOfSignature,
      signerId: step.signerId,
      signerName: step.signerName,
      signerRole: step.signerRole,
      signedAtUtc: step.signedAtUtc,
      recordDigest: step.overrideRecordDigest || recordDigest,
      prevHash: step.overridePrevHash || prevHash
    });
    if (step.overrideEntryHash) {
      entry.entryHash = step.overrideEntryHash;
    }
    ledger.push(entry);
    prevHash = entry.entryHash;
  });
  return ledger;
}

/**
 * Parse semver-like SOP version tags (e.g. "v2.4", "3.1.0") for accurate stale comparison.
 */
export function compareRevision(referenced, active) {
  if (!referenced || !active) return 0;
  const parse = (v) =>
    String(v)
      .replace(/^v/i, '')
      .split('.')
      .map((n) => parseInt(n, 10) || 0);
  const a = parse(referenced);
  const b = parse(active);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff < 0 ? -1 : 1;
  }
  return 0;
}

/**
 * Calendar day difference between ISO timestamps/dates.
 */
export function daysBetween(startIso, endIso) {
  if (!startIso || !endIso) return 0;
  const ms = Date.parse(endIso) - Date.parse(startIso);
  if (Number.isNaN(ms)) return 0;
  return Math.max(0, Math.floor(ms / 86400000));
}

/**
 * 1. Teamwork Graph Multi-Hop BFS/DFS Blast-Radius & Lineage Traversal.
 * Detects orphaned CAPAs, stale SOP revisions, missing VoE, overdue 30-day FDA MDR windows,
 * and blast-radius impacted device lots & units.
 */
export function analyzeCapaGraph(dataset, asOfDate = '2026-12-05T12:00:00Z') {
  const { capa, nodes = [], edges = [] } = dataset;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const adj = new Map();
  const revAdj = new Map();

  for (const n of nodes) {
    adj.set(n.id, []);
    revAdj.set(n.id, []);
  }
  for (const e of edges) {
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!revAdj.has(e.to)) revAdj.set(e.to, []);
    adj.get(e.from).push(e);
    revAdj.get(e.to).push(e);
  }

  const rootId = capa.ari || nodes.find((n) => n.type === 'CAPA')?.id;
  const hopMap = new Map();
  const visited = new Set();
  const queue = [];

  if (rootId && nodeMap.has(rootId)) {
    visited.add(rootId);
    hopMap.set(rootId, 0);
    queue.push({ id: rootId, hop: 0 });
  }

  // BFS for shortest Teamwork Graph hop distance from root CAPA ARI
  while (queue.length > 0) {
    const { id, hop } = queue.shift();
    const outgoing = adj.get(id) || [];
    const incoming = revAdj.get(id) || [];
    for (const edge of [...outgoing, ...incoming]) {
      const nextId = edge.from === id ? edge.to : edge.from;
      if (!visited.has(nextId) && nodeMap.has(nextId)) {
        visited.add(nextId);
        hopMap.set(nextId, hop + 1);
        queue.push({ id: nextId, hop: hop + 1 });
      }
    }
  }

  // DFS to enumerate directed lineage paths starting from the root CAPA
  const lineagePaths = [];
  const dfs = (currentId, path, depth) => {
    if (depth > 5) return;
    const outgoing = adj.get(currentId) || [];
    if (outgoing.length === 0) {
      lineagePaths.push(path);
      return;
    }
    for (const edge of outgoing) {
      if (path.some((step) => step.nodeId === edge.to)) continue;
      dfs(
        edge.to,
        [...path, { nodeId: edge.to, relation: edge.relation, edgeId: edge.id }],
        depth + 1
      );
    }
  };
  if (rootId && nodeMap.has(rootId)) {
    dfs(rootId, [{ nodeId: rootId, relation: 'ROOT', edgeId: null }], 0);
  }

  const sopNodes = nodes.filter((n) => n.type === 'SOP' && visited.has(n.id));
  const voeNodes = nodes.filter((n) => n.type === 'VOE' && visited.has(n.id));
  const lotNodes = nodes.filter((n) => n.type === 'DEVICE_LOT' && visited.has(n.id));
  const reviewerNodes = nodes.filter((n) => n.type === 'QA_REVIEWER' && visited.has(n.id));

  const staleSops = [];
  const brokenEdges = [];

  for (const edge of edges) {
    const target = nodeMap.get(edge.to);
    const source = nodeMap.get(edge.from);
    let edgeStatus = edge.status || 'VALID';
    let issueReason = null;

    if (target && target.type === 'SOP') {
      const refVer = edge.referencedVersion || capa.sopReferencedVersion;
      const activeVer = target.activeVersion;
      if (refVer && activeVer && compareRevision(refVer, activeVer) < 0) {
        edgeStatus = 'STALE_REVISION';
        issueReason = `CAPA references ${target.code} ${refVer}, but Confluence active approved revision is ${activeVer}`;
        staleSops.push({
          sopId: target.id,
          code: target.code,
          title: target.label,
          referencedVersion: refVer,
          activeVersion: activeVer,
          edgeId: edge.id
        });
      }
    }

    if (edge.status === 'BROKEN' || edge.status === 'MISSING_LINK') {
      edgeStatus = 'BROKEN';
      issueReason = edge.issueReason || 'Required regulatory traceability link missing or unverified';
    }

    if (target && target.type === 'VOE' && target.status !== 'VERIFIED') {
      edgeStatus = 'PENDING_VOE';
      issueReason = `Verification of Effectiveness (${target.code}) is ${target.status}`;
    }

    if (edgeStatus !== 'VALID') {
      brokenEdges.push({
        edgeId: edge.id,
        from: edge.from,
        fromLabel: source?.label || edge.from,
        to: edge.to,
        toLabel: target?.label || edge.to,
        relation: edge.relation,
        status: edgeStatus,
        reason: issueReason
      });
    }
  }

  const verifiedSopEdges = edges.filter(
    (e) =>
      (e.relation === 'jira_issue_linked_confluence_page' || e.relation === 'VERIFIED_BY_SOP') &&
      e.status !== 'BROKEN' &&
      nodeMap.get(e.to)?.type === 'SOP'
  );
  const orphanedCapa = sopNodes.length === 0 || verifiedSopEdges.length === 0;

  const hasVerifiedVoe =
    capa.voeStatus === 'VERIFIED' && voeNodes.some((v) => v.status === 'VERIFIED');
  const missingVoe = !hasVerifiedVoe;

  const daysSinceAware = daysBetween(capa.eventAwareDate, asOfDate);
  const mdrWindowDays = 30;
  const mdrOverdue = Boolean(capa.mdrReportable && !capa.mdrSubmitted && daysSinceAware > mdrWindowDays);
  const mdrDaysRemaining = capa.mdrReportable
    ? capa.mdrSubmitted
      ? 0
      : mdrWindowDays - daysSinceAware
    : null;

  const impactedLots = lotNodes.map((lot) => ({
    id: lot.id,
    lotNumber: lot.code,
    label: lot.label,
    unitsShipped: lot.unitsShipped || 0,
    distributionStatus: lot.distributionStatus || 'FIELD_DEPLOYED',
    hopDistance: hopMap.get(lot.id) ?? null
  }));
  const totalImpactedUnits = impactedLots.reduce((acc, l) => acc + l.unitsShipped, 0);
  const maxHop = Math.max(0, ...[...hopMap.values()]);

  const findings = [];
  if (orphanedCapa) {
    findings.push({
      code: 'ORPHANED_CAPA_NO_SOP',
      severity: 'CRITICAL',
      clause: 'ISO 13485 §7.3.9',
      message: `${capa.key} has no verified Teamwork Graph link to a controlled Confluence SOP or IQ/OQ/PQ validation protocol.`
    });
  }
  for (const s of staleSops) {
    findings.push({
      code: 'STALE_SOP_REVISION',
      severity: 'CRITICAL',
      clause: 'ISO 13485 §7.3.9',
      message: `${capa.key} references stale ${s.code} (${s.referencedVersion}); active Confluence SOP revision is ${s.activeVersion}.`
    });
  }
  if (missingVoe) {
    findings.push({
      code: 'MISSING_VOE',
      severity: 'HIGH',
      clause: 'ISO 13485 §8.5.2',
      message: `Verification of Effectiveness (VoE) is ${capa.voeStatus || 'MISSING'}; CAPA closure prohibited without statistical effectiveness proof.`
    });
  }
  if (mdrOverdue) {
    findings.push({
      code: 'FDA_MDR_30D_OVERDUE',
      severity: 'CRITICAL',
      clause: '21 CFR 803.50',
      message: `FDA 30-day MDR reporting window breached (${daysSinceAware} days elapsed since awareness date ${capa.eventAwareDate}; ${daysSinceAware - 30} days overdue).`
    });
  }

  return {
    rootAri: rootId,
    asOfDate,
    nodeCount: nodes.length,
    edgeCount: edges.length,
    reachableNodeCount: visited.size,
    maxHopDistance: maxHop,
    hopDistances: Object.fromEntries(hopMap.entries()),
    lineagePaths,
    orphanedCapa,
    staleSops,
    missingVoe,
    mdrReportable: Boolean(capa.mdrReportable),
    mdrSubmitted: Boolean(capa.mdrSubmitted),
    daysSinceAware,
    mdrDaysRemaining,
    mdrOverdue,
    impactedLots,
    totalImpactedUnits,
    reviewerCount: reviewerNodes.length,
    brokenEdges,
    findings
  };
}

/**
 * 2. FDA 21 CFR Part 11 Cryptographic E-Signature Chain Auditor.
 * Verifies SHA-256 chain continuity, record payload digest binding, author != QA independence,
 * monotonic UTC timestamps, and required regulatory signature roles.
 */
export function auditPart11Chain(records = [], capa = {}) {
  const currentRecordDigest = computeRecordDigest(capa);
  const violations = [];
  const verifiedEntries = [];

  let expectedPrevHash = GENESIS_HASH;
  let lastTimestampMs = -Infinity;
  let authorSignerId = null;
  let chainIntact = true;
  let tamperDetected = false;
  let independencePass = true;
  let timestampsMonotonic = true;

  const meaningsSeen = new Set();

  records.forEach((entry, index) => {
    const seq = index + 1;
    const expectedPayload = {
      sequence: entry.sequence,
      meaningOfSignature: entry.meaningOfSignature,
      signerId: entry.signerId,
      signerName: entry.signerName,
      signerRole: entry.signerRole,
      signedAtUtc: entry.signedAtUtc,
      recordDigest: entry.recordDigest,
      prevHash: entry.prevHash
    };
    const recomputedHash = sha256Hex(canonicalize(expectedPayload));
    const entryViolations = [];

    if (entry.prevHash !== expectedPrevHash) {
      chainIntact = false;
      tamperDetected = true;
      entryViolations.push('PREV_HASH_BROKEN');
      violations.push({
        sequence: seq,
        code: 'PREV_HASH_BROKEN',
        severity: 'CRITICAL',
        clause: '21 CFR 11.50',
        message: `Entry #${seq} prevHash mismatch (expected ${expectedPrevHash.slice(0, 12)}…, got ${String(entry.prevHash).slice(0, 12)}…).`
      });
    }

    if (recomputedHash !== entry.entryHash) {
      chainIntact = false;
      tamperDetected = true;
      entryViolations.push('ENTRY_HASH_TAMPERED');
      violations.push({
        sequence: seq,
        code: 'ENTRY_HASH_TAMPERED',
        severity: 'CRITICAL',
        clause: '21 CFR 11.50',
        message: `Entry #${seq} (${entry.meaningOfSignature}) SHA-256 digest mismatch — signature envelope altered.`
      });
    }

    if (entry.recordDigest !== currentRecordDigest) {
      chainIntact = false;
      tamperDetected = true;
      entryViolations.push('RECORD_PAYLOAD_TAMPERED');
      violations.push({
        sequence: seq,
        code: 'RECORD_PAYLOAD_TAMPERED',
        severity: 'CRITICAL',
        clause: '21 CFR 11.70',
        message: `Entry #${seq} signed recordDigest (${entry.recordDigest.slice(0, 12)}…) no longer matches live CAPA digest (${currentRecordDigest.slice(0, 12)}…) — post-signature mutation detected.`
      });
    }

    const tsMs = Date.parse(entry.signedAtUtc);
    if (Number.isNaN(tsMs) || tsMs < lastTimestampMs) {
      timestampsMonotonic = false;
      entryViolations.push('TIMESTAMP_NON_MONOTONIC');
      violations.push({
        sequence: seq,
        code: 'TIMESTAMP_NON_MONOTONIC',
        severity: 'HIGH',
        clause: '21 CFR 11.10(e)',
        message: `Entry #${seq} UTC timestamp (${entry.signedAtUtc}) is invalid or precedes previous audit entry.`
      });
    } else {
      lastTimestampMs = tsMs;
    }

    meaningsSeen.add(entry.meaningOfSignature);
    if (entry.meaningOfSignature === 'Author') {
      authorSignerId = entry.signerId;
    } else if (
      (entry.meaningOfSignature === 'QA_Review' || entry.meaningOfSignature === 'Regulatory_Release') &&
      authorSignerId &&
      entry.signerId === authorSignerId
    ) {
      independencePass = false;
      entryViolations.push('SIGNER_CONFLICT_OF_INTEREST');
      violations.push({
        sequence: seq,
        code: 'SIGNER_CONFLICT_OF_INTEREST',
        severity: 'CRITICAL',
        clause: '21 CFR 11.100',
        message: `Independence breach: ${entry.signerName} (${entry.signerId}) signed both Author and ${entry.meaningOfSignature}.`
      });
    }

    verifiedEntries.push({
      ...entry,
      recomputedHash,
      status: entryViolations.length === 0 ? 'VERIFIED' : 'INVALID',
      issues: entryViolations
    });

    expectedPrevHash = entry.entryHash;
  });

  const requiredMeanings = ['Author', 'QA_Review', 'Regulatory_Release'];
  const missingMeanings = requiredMeanings.filter((m) => !meaningsSeen.has(m));
  if (records.length === 0) {
    chainIntact = false;
    violations.push({
      sequence: 0,
      code: 'NO_SIGNATURES',
      severity: 'CRITICAL',
      clause: '21 CFR 11.50',
      message: 'Zero electronic signatures recorded on this CAPA.'
    });
  } else if (missingMeanings.length > 0) {
    violations.push({
      sequence: records.length,
      code: 'INCOMPLETE_SIGNATURES',
      severity: 'HIGH',
      clause: '21 CFR 11.50',
      message: `Missing required Part 11 signature meanings: ${missingMeanings.join(', ')}.`
    });
  }

  return {
    currentRecordDigest,
    totalSignatures: records.length,
    chainIntact,
    tamperDetected,
    independencePass,
    timestampsMonotonic,
    missingMeanings,
    completeForRelease: chainIntact && !tamperDetected && independencePass && timestampsMonotonic && missingMeanings.length === 0 && records.length >= 3,
    status: tamperDetected
      ? 'TAMPER_DETECTED'
      : !independencePass
        ? 'INDEPENDENCE_BREACH'
        : missingMeanings.length > 0
          ? 'PENDING_SIGNATURES'
          : 'VERIFIED_CHAIN',
    verifiedEntries,
    violations
  };
}

/**
 * Interactive 1-Byte Record Tamper Simulator: alters 1 character in the CAPA corrective action
 * plan WITHOUT re-signing the 21 CFR Part 11 ledger, proving SHA-256 tamper detection.
 */
export function simulatePart11Tamper(dataset) {
  const clone = JSON.parse(JSON.stringify(dataset));
  const original = clone.capa.correctiveActionPlan || 'Approved plan';
  clone.capa.correctiveActionPlan = original.endsWith('.')
    ? original.slice(0, -1) + '!'
    : original + ' ';
  clone.tamperMetadata = {
    tamperedField: 'capa.correctiveActionPlan',
    byteDelta: 1,
    description: '1-byte silent post-signature edit injected into correctiveActionPlan without re-executing Part 11 signing ceremony.'
  };
  return clone;
}

/**
 * 3. ISO 13485 §8.5.2 / FDA 21 CFR / IEC 62304 Readiness Scorer (0-100, Grade A-F, Gate Verdict).
 */
export function scoreComplianceReadiness(dataset, graphAnalysis, part11Audit) {
  const { capa } = dataset;

  const hasRootCause =
    Boolean(capa.rootCauseSummary && capa.rootCauseSummary.trim().length >= 25) &&
    Boolean(capa.correctiveActionPlan && capa.correctiveActionPlan.trim().length >= 25);

  const sopCurrent = !graphAnalysis.orphanedCapa && graphAnalysis.staleSops.length === 0;
  const voeClosed = !graphAnalysis.missingVoe;
  const part11ChainValid =
    part11Audit.chainIntact && !part11Audit.tamperDetected && part11Audit.missingMeanings.length === 0;
  const part11ChainPartial =
    part11Audit.chainIntact && !part11Audit.tamperDetected && part11Audit.totalSignatures >= 2;
  const signerIndependent = part11Audit.independencePass && part11Audit.totalSignatures >= 2;
  const mdrCompliant = !graphAnalysis.mdrOverdue;
  const swTraceContainment =
    !capa.softwareImpacted ||
    (Boolean(capa.iec62304VerificationId) &&
      graphAnalysis.staleSops.length === 0 &&
      !graphAnalysis.orphanedCapa);

  const clauses = [
    {
      clause: '21 CFR 820.100',
      standard: 'FDA QSR / QMSR',
      title: 'CAPA Root Cause & Corrective Action Plan',
      weight: 18,
      earned: hasRootCause ? 18 : 0,
      status: hasRootCause ? 'PASS' : 'FAIL',
      detail: hasRootCause
        ? 'Documented root cause investigation and actionable CAPA plan verified.'
        : 'Incomplete root cause analysis or corrective action plan (< 25 chars).'
    },
    {
      clause: 'ISO 13485 §7.3.9',
      standard: 'ISO 13485:2016',
      title: 'Design History File & SOP Revision Currency',
      weight: 16,
      earned: sopCurrent ? 16 : 0,
      status: sopCurrent ? 'PASS' : 'FAIL',
      detail: sopCurrent
        ? 'All Teamwork Graph Confluence SOP & IQ/OQ/PQ links match active approved revisions.'
        : graphAnalysis.orphanedCapa
          ? 'Orphaned CAPA — missing verified Teamwork Graph link to a controlled Confluence SOP.'
          : `Stale SOP revision drift detected (${graphAnalysis.staleSops.map((s) => `${s.code}: ${s.referencedVersion} vs ${s.activeVersion}`).join('; ')}).`
    },
    {
      clause: 'ISO 13485 §8.5.2',
      standard: 'ISO 13485:2016',
      title: 'Verification of Effectiveness (VoE)',
      weight: 16,
      earned: voeClosed ? 16 : capa.voeStatus === 'IN_PROGRESS' ? 6 : 0,
      status: voeClosed ? 'PASS' : capa.voeStatus === 'IN_PROGRESS' ? 'WARN' : 'FAIL',
      detail: voeClosed
        ? 'Statistical Verification of Effectiveness protocol completed and linked in Teamwork Graph.'
        : `VoE status is ${capa.voeStatus || 'MISSING'} — effectiveness confirmation required prior to release.`
    },
    {
      clause: '21 CFR 11.50',
      standard: 'FDA 21 CFR Part 11',
      title: 'Tamper-Evident E-Signature Hash Chain',
      weight: 16,
      earned: part11Audit.tamperDetected ? 0 : part11ChainValid ? 16 : part11ChainPartial ? 10 : 0,
      status: part11Audit.tamperDetected ? 'FAIL' : part11ChainValid ? 'PASS' : part11ChainPartial ? 'WARN' : 'FAIL',
      detail: part11Audit.tamperDetected
        ? 'CRITICAL: SHA-256 hash chain broken — post-signature mutation detected!'
        : part11ChainValid
          ? `All ${part11Audit.totalSignatures} SHA-256 signatures verified (Author, QA_Review, Regulatory_Release).`
          : `Chain intact (${part11Audit.totalSignatures} signed), awaiting: ${part11Audit.missingMeanings.join(', ')}.`
    },
    {
      clause: '21 CFR 11.100',
      standard: 'FDA 21 CFR Part 11',
      title: 'Signer Independence (QA != Author) & Unique Identity',
      weight: 12,
      earned: signerIndependent ? 12 : 0,
      status: signerIndependent ? 'PASS' : 'FAIL',
      detail: signerIndependent
        ? 'Independent Author, QA Reviewer, and Regulatory Release Atlassian accounts verified.'
        : 'Conflict of interest or insufficient independent signers detected.'
    },
    {
      clause: '21 CFR 803.50',
      standard: 'FDA MDR Reporting',
      title: '30-Day Medical Device Reporting Window',
      weight: 12,
      earned: mdrCompliant ? 12 : 0,
      status: mdrCompliant ? 'PASS' : 'FAIL',
      detail: !capa.mdrReportable
        ? 'Non-MDR manufacturing variance — 30-day FDA MedWatch filing not triggered.'
        : capa.mdrSubmitted
          ? `FDA eMDR submitted within statutory 30-day window (${graphAnalysis.daysSinceAware} days from awareness).`
          : mdrCompliant
            ? `MDR reportable — ${graphAnalysis.mdrDaysRemaining} days remaining in 30-day statutory window.`
            : `STATUTORY BREACH: ${graphAnalysis.daysSinceAware} days elapsed since awareness without FDA eMDR submission.`
    },
    {
      clause: 'IEC 62304 §5.5',
      standard: 'IEC 62304',
      title: 'Software / Firmware Verification & Blast-Radius Containment',
      weight: 10,
      earned: swTraceContainment ? 10 : 0,
      status: swTraceContainment ? 'PASS' : 'FAIL',
      detail: !capa.softwareImpacted
        ? 'Hardware / sterile barrier scope — IEC 62304 software trace N/A (compliant).'
        : swTraceContainment
          ? `Firmware/software verification record ${capa.iec62304VerificationId} linked cleanly across device lots.`
          : 'Software-impacted CAPA lacks verified IEC 62304 trace or references stale validation SOP.'
    }
  ];

  const score = clauses.reduce((sum, c) => sum + c.earned, 0);
  const grade =
    score >= 92 ? 'A' : score >= 82 ? 'B' : score >= 70 ? 'C' : score >= 55 ? 'D' : 'F';

  const blockingClauses = clauses.filter((c) => c.status === 'FAIL');
  const warningClauses = clauses.filter((c) => c.status === 'WARN');

  let gateDecision = 'RELEASE_READY';
  let gateHeadline = 'Cleared for Regulatory Release — Full DHF & Part 11 Integrity Confirmed';

  const criticalRecallTrigger =
    part11Audit.tamperDetected ||
    graphAnalysis.mdrOverdue ||
    (capa.fdaClass === 'Class III' && (graphAnalysis.staleSops.length > 0 || graphAnalysis.orphanedCapa) && graphAnalysis.totalImpactedUnits > 0);

  if (criticalRecallTrigger) {
    gateDecision = 'FDA_RECALL_HOLD';
    gateHeadline = part11Audit.tamperDetected
      ? 'FDA RECALL HOLD — 21 CFR Part 11 Cryptographic Tamper Detected'
      : graphAnalysis.mdrOverdue
        ? 'FDA RECALL HOLD — 30-Day 21 CFR 803.50 MDR Window Breached & Active Field Blast Radius'
        : 'FDA RECALL HOLD — Class III Device Traceability Fracture Across Active Field Lots';
  } else if (blockingClauses.length > 0 || warningClauses.length > 0 || score < 90) {
    gateDecision = 'CAPA_HOLD';
    gateHeadline = `CAPA HOLD — ${blockingClauses.length} Blocking Clause(s) & ${warningClauses.length} Open Verification Gate(s)`;
  }

  const remediationPlan = [];
  for (const c of [...blockingClauses, ...warningClauses]) {
    remediationPlan.push({
      priority: c.status === 'FAIL' ? 'P0_BLOCKER' : 'P1_REQUIRED',
      clause: c.clause,
      action:
        c.clause === 'ISO 13485 §7.3.9'
          ? 'Link CAPA Jira issue to latest approved Confluence SOP revision and re-run IQ/OQ/PQ impact assessment.'
          : c.clause === 'ISO 13485 §8.5.2'
            ? 'Complete statistical Verification of Effectiveness (VoE) protocol and attach approved report to Teamwork Graph.'
            : c.clause === '21 CFR 11.50'
              ? part11Audit.tamperDetected
                ? 'Quarantine tampered record, open deviation investigation, restore immutable baseline, and re-execute Part 11 signing.'
                : `Capture missing Part 11 e-signatures (${part11Audit.missingMeanings.join(', ')}) with bound SHA-256 record digest.`
              : c.clause === '21 CFR 11.100'
                ? 'Assign an independent QA Lead (different Atlassian accountId from Author) to re-sign QA_Review.'
                : c.clause === '21 CFR 803.50'
                  ? 'Immediately file FDA eMDR Form 3500A and quarantine affected field device lots.'
                  : 'Complete IEC 62304 §5.5 software verification trace and link regression test protocol.'
    });
  }

  return {
    score,
    grade,
    gateDecision,
    gateHeadline,
    clauses,
    blockingCount: blockingClauses.length,
    warningCount: warningClauses.length,
    remediationPlan
  };
}

/**
 * 4. Build FDA Inspection Readiness Dossier (Markdown) + valid Jira ADF v1 JSON DHF Matrix.
 */
export function buildAuditDossier(evaluation) {
  const { capa, graphAnalysis, part11Audit, compliance, teamworkGraphSource } = evaluation;
  const generatedAt = graphAnalysis.asOfDate;

  const clauseRowsMd = compliance.clauses
    .map((c) => `| ${c.clause} | ${c.title} | **${c.status}** | ${c.earned}/${c.weight} | ${c.detail} |`)
    .join('\n');

  const sigRowsMd = part11Audit.verifiedEntries
    .map(
      (s) =>
        `| #${s.sequence} | ${s.meaningOfSignature} | ${s.signerName} (${s.signerRole}) | ${s.signedAtUtc} | \`${s.entryHash.slice(0, 16)}…\` | **${s.status}** |`
    )
    .join('\n');

  const lotRowsMd =
    graphAnalysis.impactedLots.length > 0
      ? graphAnalysis.impactedLots
          .map(
            (l) =>
              `| ${l.lotNumber} | ${l.label} | Hop ${l.hopDistance} | ${l.unitsShipped.toLocaleString('en-US')} | ${l.distributionStatus} |`
          )
          .join('\n')
      : '| None | No active field lots linked | — | 0 | N/A |';

  const markdown = [
    `# BioTrace CAPA — FDA Inspection Readiness & DHF Traceability Dossier`,
    ``,
    `- **CAPA Record:** \`${capa.key}\` — ${capa.title}`,
    `- **Device Family / Classification:** ${capa.deviceFamily} (${capa.fdaClass})`,
    `- **Regulatory Gate Verdict:** **${compliance.gateDecision}** (Score: **${compliance.score}/100**, Grade **${compliance.grade}**)`,
    `- **Teamwork Graph Source:** ${teamworkGraphSource || 'Atlassian Teamwork Graph API (/graphql/twg)'}`,
    `- **Canonical Record SHA-256 Digest:** \`${part11Audit.currentRecordDigest}\``,
    `- **Generated UTC:** ${generatedAt}`,
    ``,
    `## 1. Executive Gate Summary`,
    `> ${compliance.gateHeadline}`,
    ``,
    `- Reachable Teamwork Graph Nodes: **${graphAnalysis.reachableNodeCount}** across **${graphAnalysis.maxHopDistance}** hops`,
    `- Stale SOP Revisions Detected: **${graphAnalysis.staleSops.length}**`,
    `- Impacted Manufacturing / Field Device Lots: **${graphAnalysis.impactedLots.length}** (**${graphAnalysis.totalImpactedUnits.toLocaleString('en-US')}** units)`,
    `- 21 CFR Part 11 Ledger Integrity: **${part11Audit.status}**`,
    ``,
    `## 2. Statutory Clause Matrix (FDA 21 CFR / ISO 13485 / IEC 62304)`,
    `| Clause | Control Requirement | Status | Score | Verification Evidence |`,
    `| --- | --- | --- | --- | --- |`,
    clauseRowsMd,
    ``,
    `## 3. 21 CFR Part 11 Cryptographic E-Signature Chain`,
    `| Seq | Meaning | Signer | Signed UTC | Entry SHA-256 | Integrity |`,
    `| --- | --- | --- | --- | --- | --- |`,
    sigRowsMd || '| — | No signatures | — | — | — | INVALID |',
    ``,
    `## 4. Teamwork Graph Device Lot Blast Radius`,
    `| Lot Code | Assembly / Batch | Graph Distance | Units | Status |`,
    `| --- | --- | --- | --- | --- |`,
    lotRowsMd,
    ``,
    `## 5. Required Remediation Actions`,
    ...(compliance.remediationPlan.length > 0
      ? compliance.remediationPlan.map((r, i) => `${i + 1}. **[${r.priority} · ${r.clause}]** ${r.action}`)
      : ['1. **CLEARED** — Zero open CAPA blockers. Record is ready for FDA/ISO 13485 inspection archive.'])
  ].join('\n');

  const panelType =
    compliance.gateDecision === 'RELEASE_READY'
      ? 'success'
      : compliance.gateDecision === 'FDA_RECALL_HOLD'
        ? 'error'
        : 'warning';

  const adfCell = (text, header = false) => ({
    type: header ? 'tableHeader' : 'tableCell',
    content: [
      {
        type: 'paragraph',
        content: [{ type: 'text', text: String(text) }]
      }
    ]
  });

  const adf = {
    version: 1,
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 2 },
        content: [{ type: 'text', text: `BioTrace CAPA Regulatory Gate — ${capa.key}` }]
      },
      {
        type: 'panel',
        attrs: { panelType },
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                text: `${compliance.gateDecision} · Score ${compliance.score}/100 (Grade ${compliance.grade}) — ${compliance.gateHeadline}`,
                marks: [{ type: 'strong' }]
              }
            ]
          }
        ]
      },
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Device: ', marks: [{ type: 'strong' }] },
          { type: 'text', text: `${capa.deviceFamily} (${capa.fdaClass})  |  ` },
          { type: 'text', text: 'Part 11 Digest: ', marks: [{ type: 'strong' }] },
          { type: 'text', text: part11Audit.currentRecordDigest.slice(0, 24) + '…', marks: [{ type: 'code' }] },
          { type: 'text', text: `  |  Impacted Units: ${graphAnalysis.totalImpactedUnits.toLocaleString('en-US')}` }
        ]
      },
      {
        type: 'table',
        attrs: { isNumberColumnEnabled: false, layout: 'default' },
        content: [
          {
            type: 'tableRow',
            content: [
              adfCell('Clause', true),
              adfCell('Requirement', true),
              adfCell('Status', true),
              adfCell('Score', true),
              adfCell('Evidence', true)
            ]
          },
          ...compliance.clauses.map((c) => ({
            type: 'tableRow',
            content: [
              adfCell(c.clause),
              adfCell(c.title),
              adfCell(c.status),
              adfCell(`${c.earned}/${c.weight}`),
              adfCell(c.detail)
            ]
          }))
        ]
      },
      {
        type: 'paragraph',
        content: [
          {
            type: 'text',
            text: `21 CFR Part 11 Chain: ${part11Audit.status} (${part11Audit.totalSignatures} signatures) · Runs on Atlassian Forge (0 external egress).`,
            marks: [{ type: 'em' }]
          }
        ]
      }
    ]
  };

  return { generatedAt, markdown, adf };
}

/**
 * Unified end-to-end CAPA evaluation pipeline.
 */
export function evaluateCapaCase(dataset, options = {}) {
  const asOfDate = options.asOfDate || '2026-12-05T12:00:00Z';
  const working = options.simulateTamper ? simulatePart11Tamper(dataset) : dataset;
  const graphAnalysis = analyzeCapaGraph(working, asOfDate);
  const part11Audit = auditPart11Chain(working.signatures || [], working.capa);
  const compliance = scoreComplianceReadiness(working, graphAnalysis, part11Audit);

  const evaluation = {
    id: working.id,
    capa: working.capa,
    nodes: working.nodes,
    edges: working.edges,
    signatures: working.signatures || [],
    tampered: Boolean(options.simulateTamper || working.tamperMetadata),
    tamperMetadata: working.tamperMetadata || null,
    teamworkGraphSource: options.teamworkGraphSource || working.teamworkGraphSource || 'Atlassian Teamwork Graph API (/graphql/twg)',
    graphAnalysis,
    part11Audit,
    compliance
  };

  evaluation.dossier = buildAuditDossier(evaluation);
  return evaluation;
}
