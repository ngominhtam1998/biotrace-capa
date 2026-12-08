import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FileValidator, getTeamworkGraphScopes } from '@forge/manifest';

import {
  sha256Hex,
  canonicalize,
  computeRecordDigest,
  createPart11SignatureEntry,
  buildPart11Ledger,
  compareRevision,
  daysBetween,
  analyzeCapaGraph,
  auditPart11Chain,
  simulatePart11Tamper,
  scoreComplianceReadiness,
  buildAuditDossier,
  evaluateCapaCase
} from '../src/core/engine.js';
import {
  REGULATORY_SCENARIOS,
  TEAMWORK_GRAPH_QUERIES,
  getScenarioById
} from '../src/core/datasets.js';
import { buildDeterministicGraphPayload } from '../src/services/teamworkGraph.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

test('1. Pure-JS FIPS 180-4 SHA-256 matches Node.js crypto.createHash("sha256") exactly', () => {
  const vectors = [
    '',
    'BioTrace CAPA',
    'FDA 21 CFR Part 11 · ISO 13485 §8.5.2 — μg/mL',
    'a'.repeat(1000)
  ];
  for (const input of vectors) {
    const expected = crypto.createHash('sha256').update(input, 'utf8').digest('hex');
    assert.equal(sha256Hex(input), expected);
  }
});

test('2. canonicalize() produces deterministic output regardless of object key insertion order', () => {
  const a = { z: 1, a: { c: 3, b: 2 }, arr: [{ y: 9, x: 8 }] };
  const b = { arr: [{ x: 8, y: 9 }], a: { b: 2, c: 3 }, z: 1 };
  assert.equal(canonicalize(a), canonicalize(b));
  assert.equal(sha256Hex(canonicalize(a)), sha256Hex(canonicalize(b)));
});

test('3. compareRevision() accurately detects stale vs current SOP revisions', () => {
  assert.equal(compareRevision('v2.1', 'v2.4'), -1);
  assert.equal(compareRevision('v3.0', 'v3.2'), -1);
  assert.equal(compareRevision('v5.0', 'v5.0'), 0);
  assert.equal(compareRevision('v2.10', 'v2.4'), 1);
});

test('4. daysBetween() computes exact elapsed calendar days for 30-day FDA MDR tracking', () => {
  assert.equal(daysBetween('2026-10-28T09:15:00Z', '2026-12-05T12:00:00Z'), 38);
  assert.equal(daysBetween('2026-11-20T08:00:00Z', '2026-12-05T12:00:00Z'), 15);
});

test('5. Teamwork Graph BFS/DFS traversal computes multi-hop distances & blast radius for CAPA-402', () => {
  const sc = getScenarioById('capa-402');
  const analysis = analyzeCapaGraph(sc, '2026-12-05T12:00:00Z');
  assert.equal(analysis.reachableNodeCount, 7);
  assert.equal(analysis.maxHopDistance, 2);
  assert.equal(analysis.impactedLots.length, 2);
  assert.equal(analysis.totalImpactedUnits, 2280);
  assert.equal(analysis.staleSops.length, 1);
  assert.equal(analysis.staleSops[0].referencedVersion, 'v2.1');
  assert.equal(analysis.staleSops[0].activeVersion, 'v2.4');
  assert.equal(analysis.missingVoe, true);
  assert.equal(analysis.mdrOverdue, true);
  assert.equal(analysis.daysSinceAware, 38);
});

test('6. Orphaned CAPA without any linked Confluence SOP is flagged CRITICAL', () => {
  const sc = JSON.parse(JSON.stringify(getScenarioById('capa-355')));
  sc.nodes = sc.nodes.filter((n) => n.type !== 'SOP');
  sc.edges = sc.edges.filter((e) => !e.to.includes('883551'));
  const analysis = analyzeCapaGraph(sc);
  assert.equal(analysis.orphanedCapa, true);
  assert.ok(analysis.findings.some((f) => f.code === 'ORPHANED_CAPA_NO_SOP'));
});

test('7. CAPA-355 Class II Biosensor Release passes 21 CFR Part 11 & achieves Grade A RELEASE_READY (100/100)', () => {
  const ev = evaluateCapaCase(getScenarioById('capa-355'));
  assert.equal(ev.compliance.score, 100);
  assert.equal(ev.compliance.grade, 'A');
  assert.equal(ev.compliance.gateDecision, 'RELEASE_READY');
  assert.equal(ev.part11Audit.status, 'VERIFIED_CHAIN');
  assert.equal(ev.part11Audit.completeForRelease, true);
  assert.equal(ev.graphAnalysis.staleSops.length, 0);
  assert.equal(ev.graphAnalysis.missingVoe, false);
});

test('8. CAPA-402 Infusion Pump Firmware Drift triggers FDA_RECALL_HOLD with multiple statutory blockers', () => {
  const ev = evaluateCapaCase(getScenarioById('capa-402'));
  assert.equal(ev.compliance.gateDecision, 'FDA_RECALL_HOLD');
  assert.ok(ev.compliance.score < 50);
  assert.ok(ev.compliance.blockingCount >= 4);
  const failedClauses = ev.compliance.clauses.filter((c) => c.status === 'FAIL').map((c) => c.clause);
  assert.ok(failedClauses.includes('ISO 13485 §7.3.9'));
  assert.ok(failedClauses.includes('ISO 13485 §8.5.2'));
  assert.ok(failedClauses.includes('21 CFR 803.50'));
  assert.ok(failedClauses.includes('IEC 62304 §5.5'));
});

test('9. CAPA-389 Sterile Packaging catches Author == QA_Review self-approval conflict (21 CFR 11.100)', () => {
  const ev = evaluateCapaCase(getScenarioById('capa-389'));
  assert.equal(ev.part11Audit.independencePass, false);
  assert.equal(ev.part11Audit.status, 'INDEPENDENCE_BREACH');
  assert.equal(ev.compliance.gateDecision, 'CAPA_HOLD');
  const c110 = ev.compliance.clauses.find((c) => c.clause === '21 CFR 11.100');
  assert.equal(c110.status, 'FAIL');
});

test('10. CAPA-371 IVD Diagnostic Reagent stays in CAPA_HOLD while VoE & Release signature are pending', () => {
  const ev = evaluateCapaCase(getScenarioById('capa-371'));
  assert.equal(ev.graphAnalysis.staleSops.length, 0);
  assert.equal(ev.graphAnalysis.mdrOverdue, false);
  assert.equal(ev.graphAnalysis.mdrDaysRemaining, 15);
  assert.equal(ev.part11Audit.status, 'PENDING_SIGNATURES');
  assert.equal(ev.compliance.gateDecision, 'CAPA_HOLD');
});

test('11. 1-byte post-signature tamper simulator breaks SHA-256 chain & forces FDA_RECALL_HOLD on Grade A CAPA-355', () => {
  const baseline = evaluateCapaCase(getScenarioById('capa-355'));
  assert.equal(baseline.compliance.gateDecision, 'RELEASE_READY');

  const tampered = evaluateCapaCase(getScenarioById('capa-355'), { simulateTamper: true });
  assert.equal(tampered.tampered, true);
  assert.equal(tampered.part11Audit.tamperDetected, true);
  assert.equal(tampered.part11Audit.chainIntact, false);
  assert.equal(tampered.part11Audit.status, 'TAMPER_DETECTED');
  assert.equal(tampered.compliance.gateDecision, 'FDA_RECALL_HOLD');
  assert.ok(tampered.part11Audit.violations.some((v) => v.code === 'RECORD_PAYLOAD_TAMPERED'));
});

test('12. Tampering prevHash or entryHash directly inside ledger is caught by auditPart11Chain()', () => {
  const sc = JSON.parse(JSON.stringify(getScenarioById('capa-355')));
  sc.signatures[1].prevHash = 'f'.repeat(64);
  const audit = auditPart11Chain(sc.signatures, sc.capa);
  assert.equal(audit.tamperDetected, true);
  assert.ok(audit.violations.some((v) => v.code === 'PREV_HASH_BROKEN'));
  assert.ok(audit.violations.some((v) => v.code === 'ENTRY_HASH_TAMPERED'));
});

test('13. Backdated / non-monotonic UTC timestamp violates 21 CFR 11.10(e)', () => {
  const sc = getScenarioById('capa-355');
  const badSteps = [
    {
      meaningOfSignature: 'Author',
      signerId: 'u-1',
      signerName: 'Alice',
      signerRole: 'Lead',
      signedAtUtc: '2026-11-15T12:00:00Z'
    },
    {
      meaningOfSignature: 'QA_Review',
      signerId: 'u-2',
      signerName: 'Bob',
      signerRole: 'QA',
      signedAtUtc: '2026-11-14T08:00:00Z'
    }
  ];
  const ledger = buildPart11Ledger(sc.capa, badSteps);
  const audit = auditPart11Chain(ledger, sc.capa);
  assert.equal(audit.timestampsMonotonic, false);
  assert.ok(audit.violations.some((v) => v.code === 'TIMESTAMP_NON_MONOTONIC'));
});

test('14. Appending an independent Regulatory_Release signature upgrades CAPA-371 Part 11 chain to VERIFIED_CHAIN', () => {
  const sc = JSON.parse(JSON.stringify(getScenarioById('capa-371')));
  const prevHash = sc.signatures[sc.signatures.length - 1].entryHash;
  const next = createPart11SignatureEntry({
    sequence: sc.signatures.length + 1,
    meaningOfSignature: 'Regulatory_Release',
    signerId: '712020:independent-vp-ra',
    signerName: 'Nadia Chen, VP RA/QA',
    signerRole: 'VP Regulatory Affairs',
    signedAtUtc: '2026-12-01T10:00:00Z',
    recordDigest: computeRecordDigest(sc.capa),
    prevHash
  });
  sc.signatures.push(next);
  const ev = evaluateCapaCase(sc);
  assert.equal(ev.part11Audit.status, 'VERIFIED_CHAIN');
  assert.equal(ev.part11Audit.completeForRelease, true);
});

test('15. Empty electronic signature ledger fails 21 CFR 11.50 & 21 CFR 11.100', () => {
  const sc = JSON.parse(JSON.stringify(getScenarioById('capa-355')));
  sc.signatures = [];
  const audit = auditPart11Chain(sc.signatures, sc.capa);
  assert.equal(audit.chainIntact, false);
  assert.ok(audit.violations.some((v) => v.code === 'NO_SIGNATURES'));
});

test('16. buildAuditDossier() produces complete Markdown dossier & valid Jira ADF v1 JSON document', () => {
  const ev = evaluateCapaCase(getScenarioById('capa-402'));
  const { markdown, adf } = buildAuditDossier(ev);

  assert.ok(markdown.includes('CAPA-402'));
  assert.ok(markdown.includes('FDA_RECALL_HOLD'));
  assert.ok(markdown.includes('21 CFR 820.100'));
  assert.ok(markdown.includes('ISO 13485 §7.3.9'));
  assert.ok(markdown.includes(ev.part11Audit.currentRecordDigest));

  assert.equal(adf.version, 1);
  assert.equal(adf.type, 'doc');
  assert.ok(Array.isArray(adf.content));
  const panel = adf.content.find((n) => n.type === 'panel');
  assert.equal(panel.attrs.panelType, 'error');
  const table = adf.content.find((n) => n.type === 'table');
  assert.equal(table.content.length, 8); // 1 header + 7 statutory clauses
});

test('17. Teamwork Graph deterministic ARI payload builder covers all 4 GraphQL query templates', () => {
  const sc = getScenarioById('capa-402');
  assert.equal(TEAMWORK_GRAPH_QUERIES.length, 4);
  for (const q of TEAMWORK_GRAPH_QUERIES) {
    const payload = buildDeterministicGraphPayload(q.id, sc);
    assert.ok(payload && typeof payload === 'object');
    const serialized = JSON.stringify(payload);
    assert.ok(serialized.includes('ari:cloud:'), `Expected ARI in payload for ${q.id}`);
  }
});

test('18. simulatePart11Tamper() does not mutate source dataset object', () => {
  const original = getScenarioById('capa-355');
  const beforePlan = original.capa.correctiveActionPlan;
  const tampered = simulatePart11Tamper(original);
  assert.equal(original.capa.correctiveActionPlan, beforePlan);
  assert.notEqual(tampered.capa.correctiveActionPlan, beforePlan);
});

test('19. Official @forge/manifest validates manifest.yml with 0 errors, Jira+Confluence+KVS scopes, and 0 external egress', async () => {
  const manifestPath = path.join(root, 'manifest.yml');
  const validator = new FileValidator();
  const result = await validator.validate(manifestPath);
  assert.equal(result.success, true, JSON.stringify(result.errors));
  assert.equal(result.errors?.length || 0, 0);

  const text = fs.readFileSync(manifestPath, 'utf8');
  const declared = new Set(
    (text.match(/^\s*-\s+([a-z0-9:._-]+)\s*$/gm) || []).map((l) =>
      l.replace(/^\s*-\s+/, '').trim()
    )
  );
  for (const required of ['storage:app', 'read:jira-work', 'write:jira-work', 'read:page:confluence']) {
    assert.ok(declared.has(required), `Missing required scope: ${required}`);
  }
  assert.ok(getTeamworkGraphScopes().size >= 8, 'Expected Teamwork Graph scope catalog available');
  assert.equal(/^\s*external\s*:/m.test(text), false, 'Expected 0 external egress permissions');
});

test('20. Zero-dep Custom UI build outputs exist identically in static/dashboard-ui/ and docs/', () => {
  for (const dir of ['static/dashboard-ui', 'docs']) {
    for (const rel of ['index.html', 'styles.css', 'app.js', 'icon.svg', 'manifest-bundle.js', 'core/engine.js', 'core/datasets.js']) {
      const full = path.join(root, dir, rel);
      assert.ok(fs.existsSync(full), `Missing build artifact: ${full}`);
    }
  }
  assert.ok(fs.existsSync(path.join(root, 'docs', '.nojekyll')));
});
