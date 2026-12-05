/**
 * BioTrace CAPA — Zero-Dep Clinical Control Tower SPA
 * Runs natively inside Atlassian Forge Custom UI (via globalThis.__bridge.callBridge)
 * AND standalone on GitHub Pages Sandbox using the exact same deterministic core engine.
 */

import {
  REGULATORY_SCENARIOS,
  TEAMWORK_GRAPH_QUERIES,
  getScenarioById
} from './core/datasets.js';
import {
  computeRecordDigest,
  createPart11SignatureEntry,
  evaluateCapaCase
} from './core/engine.js';
import { MANIFEST_YML } from './manifest-bundle.js';

const hasForgeBridge = () =>
  Boolean(globalThis.__bridge && typeof globalThis.__bridge.callBridge === 'function');

async function invokeForge(functionKey, payload = {}) {
  if (!hasForgeBridge()) return null;
  return await globalThis.__bridge.callBridge('invoke', { functionKey, payload });
}

const state = {
  scenarios: new Map(REGULATORY_SCENARIOS.map((s) => [s.id, JSON.parse(JSON.stringify(s))])),
  activeScenarioId: 'capa-402',
  selectedNodeId: null,
  tamperedByScenario: new Map(),
  activeTab: 'view-graph',
  activeQueryId: TEAMWORK_GRAPH_QUERIES[0].id,
  twgResponse: null,
  dossierMode: 'md',
  runtimeMode: 'SANDBOX',
  liveIssueKey: null
};

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => el.classList.remove('visible'), 2600);
}

function getActiveEvaluation() {
  const scenario = state.scenarios.get(state.activeScenarioId) || REGULATORY_SCENARIOS[0];
  const simulateTamper = Boolean(state.tamperedByScenario.get(scenario.id));
  return evaluateCapaCase(scenario, {
    simulateTamper,
    teamworkGraphSource:
      state.runtimeMode === 'FORGE'
        ? 'Live Atlassian Teamwork Graph (/graphql/twg)'
        : 'Atlassian Teamwork Graph API (/graphql/twg · Interactive Sandbox)'
  });
}

function pillClassForGate(gate) {
  if (gate === 'RELEASE_READY') return 'pill-emerald';
  if (gate === 'FDA_RECALL_HOLD') return 'pill-crimson';
  return 'pill-amber';
}

function pillClassForStatus(status) {
  if (status === 'PASS' || status === 'VERIFIED' || status === 'VERIFIED_CHAIN' || status === 'CURRENT') {
    return 'pill-emerald';
  }
  if (status === 'FAIL' || status === 'INVALID' || status === 'TAMPER_DETECTED' || status === 'CRITICAL' || status === 'CONFLICT' || status === 'INDEPENDENCE_BREACH') {
    return 'pill-crimson';
  }
  return 'pill-amber';
}

function renderScenarioBar() {
  const bar = document.getElementById('scenario-bar');
  const html = REGULATORY_SCENARIOS.map((base) => {
    const sc = state.scenarios.get(base.id);
    const ev = evaluateCapaCase(sc, { simulateTamper: Boolean(state.tamperedByScenario.get(sc.id)) });
    const active = sc.id === state.activeScenarioId ? 'active' : '';
    const gateShort =
      ev.compliance.gateDecision === 'FDA_RECALL_HOLD'
        ? 'FDA HOLD'
        : ev.compliance.gateDecision === 'RELEASE_READY'
          ? 'GRADE A'
          : 'CAPA HOLD';
    return `
      <button type="button" class="scenario-btn ${active}" data-scenario="${esc(sc.id)}">
        <div class="scenario-top">
          <span class="scenario-key">${esc(sc.capa.key)} · ${esc(sc.capa.fdaClass)}</span>
          <span class="pill ${pillClassForGate(ev.compliance.gateDecision)}">${esc(gateShort)}</span>
        </div>
        <div class="scenario-name" title="${esc(sc.capa.title)}">${esc(sc.capa.title)}</div>
        <div class="scenario-meta">
          <span>${esc(sc.capa.deviceFamily.split(' ').slice(0, 3).join(' '))}</span>
          <span class="mono">Score ${ev.compliance.score}/100</span>
        </div>
      </button>
    `;
  }).join('');
  bar.innerHTML = html;

  bar.querySelectorAll('.scenario-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeScenarioId = btn.dataset.scenario;
      state.selectedNodeId = null;
      state.twgResponse = null;
      renderAll();
    });
  });
}

function renderKpis(ev) {
  const grid = document.getElementById('kpi-grid');
  const mdrText = !ev.graphAnalysis.mdrReportable
    ? 'Non-MDR Scope'
    : ev.graphAnalysis.mdrOverdue
      ? `${ev.graphAnalysis.daysSinceAware}d Elapsed (OVERDUE)`
      : `${ev.graphAnalysis.mdrDaysRemaining}d Remaining`;

  const mdrColor = ev.graphAnalysis.mdrOverdue ? 'var(--crimson)' : 'var(--teal-deep)';

  grid.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Regulatory Gate Verdict</div>
      <div class="kpi-value">
        <span class="pill ${pillClassForGate(ev.compliance.gateDecision)}" style="font-size:12px;">${esc(ev.compliance.gateDecision)}</span>
        <span class="mono">${ev.compliance.score}/100</span>
      </div>
      <div class="kpi-sub">Grade ${esc(ev.compliance.grade)} · ${ev.compliance.blockingCount} blocker(s) · ${ev.compliance.warningCount} warning(s)</div>
    </div>

    <div class="kpi-card">
      <div class="kpi-label">Teamwork Graph Blast Radius</div>
      <div class="kpi-value">
        <span>${ev.graphAnalysis.totalImpactedUnits.toLocaleString('en-US')}</span>
        <span style="font-size:13px;font-weight:600;color:var(--ink-muted);">units</span>
      </div>
      <div class="kpi-sub">${ev.graphAnalysis.reachableNodeCount} ARI nodes · ${ev.graphAnalysis.maxHopDistance} hops · ${ev.graphAnalysis.impactedLots.length} device lot(s)</div>
    </div>

    <div class="kpi-card">
      <div class="kpi-label">21 CFR Part 11 SHA-256 Chain</div>
      <div class="kpi-value">
        <span class="pill ${pillClassForStatus(ev.part11Audit.status)}" style="font-size:12px;">${esc(ev.part11Audit.status)}</span>
      </div>
      <div class="kpi-sub mono">Digest ${esc(ev.part11Audit.currentRecordDigest.slice(0, 18))}… (${ev.part11Audit.totalSignatures} sigs)</div>
    </div>

    <div class="kpi-card">
      <div class="kpi-label">FDA 30-Day MDR &amp; SOP Gate</div>
      <div class="kpi-value" style="color:${mdrColor};font-size:16px;">${esc(mdrText)}</div>
      <div class="kpi-sub">${ev.graphAnalysis.staleSops.length} stale SOP(s) · VoE: ${esc(ev.capa.voeStatus)}</div>
    </div>
  `;

  document.getElementById('count-graph').textContent = String(ev.nodes.length);
  document.getElementById('count-gate').textContent = `${ev.compliance.clauses.filter((c) => c.status === 'PASS').length}/7`;
  document.getElementById('count-part11').textContent = String(ev.part11Audit.totalSignatures);

  const banner = document.getElementById('tamper-banner');
  if (ev.part11Audit.tamperDetected) {
    banner.classList.add('visible');
    document.getElementById('tamper-banner-text').textContent =
      ev.tamperMetadata?.description ||
      'SHA-256 cryptographic chain mismatch detected on signed CAPA payload.';
  } else {
    banner.classList.remove('visible');
  }
}

function renderGraphView(ev) {
  const container = document.getElementById('svg-graph-container');
  const layerX = [18, 250, 482, 714];
  const nodeW = 168;
  const nodeH = 68;
  const layerTitles = [
    'LAYER 0 · JIRA CAPA',
    'LAYER 1 · CONFLUENCE SOP / VoE',
    'LAYER 2 · DEVICE LOTS',
    'LAYER 3 · QA REVIEWERS'
  ];

  const byLayer = [[], [], [], []];
  ev.nodes.forEach((n) => {
    const idx = Math.max(0, Math.min(3, Number(n.layer ?? 0)));
    byLayer[idx].push(n);
  });

  const positions = new Map();
  const svgH = 330;
  const topPad = 46;
  const usableH = svgH - topPad - 18;

  byLayer.forEach((list, lIdx) => {
    const count = list.length || 1;
    const spacing = usableH / count;
    list.forEach((node, i) => {
      const y = Math.round(topPad + spacing * i + (spacing - nodeH) / 2);
      positions.set(node.id, { x: layerX[lIdx], y, cx: layerX[lIdx] + nodeW / 2, cy: y + nodeH / 2 });
    });
  });

  if (!state.selectedNodeId || !positions.has(state.selectedNodeId)) {
    state.selectedNodeId = ev.capa.ari;
  }

  const brokenMap = new Map(ev.graphAnalysis.brokenEdges.map((b) => [b.edgeId, b]));

  const laneHeaders = layerTitles
    .map(
      (t, idx) => `
      <rect x="${layerX[idx] - 8}" y="10" width="${nodeW + 16}" height="${svgH - 20}" rx="10" fill="#FFFFFF" fill-opacity="0.55" stroke="#DDE8EC" stroke-width="1"/>
      <text x="${layerX[idx] + nodeW / 2}" y="28" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748B" letter-spacing="0.06em">${esc(t)}</text>
    `
    )
    .join('');

  const edgeBadgeSvgs = [];
  const edgeSvg = ev.edges
    .map((e) => {
      const p1 = positions.get(e.from);
      const p2 = positions.get(e.to);
      if (!p1 || !p2) return '';
      const x1 = p1.x + nodeW;
      const y1 = p1.cy;
      const x2 = p2.x;
      const y2 = p2.cy;
      const mx = (x1 + x2) / 2;
      const broken = brokenMap.get(e.id);
      const stroke = broken ? '#DC2626' : '#0D9488';
      const dash = broken ? 'stroke-dasharray="7 5"' : '';
      const marker = broken ? 'url(#arrowRed)' : 'url(#arrowTeal)';
      const badgeLabel = broken
        ? broken.status === 'STALE_REVISION'
          ? 'STALE SOP'
          : broken.status === 'PENDING_VOE'
            ? 'PENDING'
            : 'NO VoE'
        : '';

      if (badgeLabel) {
        edgeBadgeSvgs.push(`
          <rect x="${mx - 29}" y="${(y1 + y2) / 2 - 9}" width="58" height="16" rx="8" fill="#FEF2F2" stroke="#FCA5A5" stroke-width="1"/>
          <text x="${mx}" y="${(y1 + y2) / 2 + 2}" text-anchor="middle" font-size="8" font-weight="800" fill="#B91C1C">${esc(badgeLabel)}</text>
        `);
      }

      return `
        <path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2 - 4} ${y2}" fill="none" stroke="${stroke}" stroke-width="${broken ? 2.4 : 1.9}" ${dash} marker-end="${marker}"/>
      `;
    })
    .join('');

  const accentForType = (node) => {
    if (node.status === 'STALE' || node.status === 'MISSING' || node.status === 'CONFLICT' || node.status === 'CRITICAL') {
      return '#DC2626';
    }
    if (node.status === 'IN_PROGRESS' || node.status === 'HOLD' || node.status === 'WARN') {
      return '#D97706';
    }
    if (node.type === 'CAPA') return '#0F766E';
    if (node.type === 'SOP' || node.type === 'VOE') return '#0284C7';
    if (node.type === 'DEVICE_LOT') return '#7C3AED';
    return '#334155';
  };

  const nodeSvg = ev.nodes
    .map((n) => {
      const pos = positions.get(n.id);
      const accent = accentForType(n);
      const selected = n.id === state.selectedNodeId;
      const hop = ev.graphAnalysis.hopDistances[n.id] ?? 0;
      const labelTrim = n.label.length > 21 ? n.label.slice(0, 20) + '…' : n.label;
      const subTrim = (n.subtitle || '').length > 25 ? n.subtitle.slice(0, 24) + '…' : n.subtitle || '';
      return `
        <g class="graph-node" data-node-id="${esc(n.id)}" style="cursor:pointer;">
          <rect x="${pos.x}" y="${pos.y}" width="${nodeW}" height="${nodeH}" rx="9" fill="#FFFFFF" stroke="${selected ? '#0D9488' : '#CBD9DF'}" stroke-width="${selected ? 2.6 : 1.2}"/>
          <rect x="${pos.x}" y="${pos.y}" width="5" height="${nodeH}" rx="3" fill="${accent}"/>
          <text x="${pos.x + 13}" y="${pos.y + 19}" font-family="Cascadia Mono, Consolas, monospace" font-size="10.5" font-weight="700" fill="${accent}">${esc(n.code)}</text>
          <rect x="${pos.x + nodeW - 44}" y="${pos.y + 8}" width="36" height="15" rx="7.5" fill="#EDF4F6"/>
          <text x="${pos.x + nodeW - 26}" y="${pos.y + 18.5}" text-anchor="middle" font-family="Cascadia Mono, Consolas, monospace" font-size="8.5" font-weight="700" fill="#475569">H${hop}</text>
          <text x="${pos.x + 13}" y="${pos.y + 39}" font-size="11.5" font-weight="700" fill="#0F172A">${esc(labelTrim)}</text>
          <text x="${pos.x + 13}" y="${pos.y + 57}" font-size="9.5" fill="#64748B">${esc(subTrim)}</text>
        </g>
      `;
    })
    .join('');

  container.innerHTML = `
    <svg viewBox="0 0 906 ${svgH}" role="img" aria-label="Teamwork Graph CAPA Lineage Diagram">
      <defs>
        <marker id="arrowTeal" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#0D9488"/>
        </marker>
        <marker id="arrowRed" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 10 5 L 0 9 z" fill="#DC2626"/>
        </marker>
      </defs>
      ${laneHeaders}
      ${edgeSvg}
      ${nodeSvg}
      <g class="edge-badges">${edgeBadgeSvgs.join('')}</g>
    </svg>
  `;

  document.getElementById('graph-hop-pill').textContent =
    `${ev.graphAnalysis.reachableNodeCount} Nodes · ${ev.graphAnalysis.maxHopDistance} Hops`;

  container.querySelectorAll('.graph-node').forEach((g) => {
    g.addEventListener('click', () => {
      state.selectedNodeId = g.dataset.nodeId;
      renderGraphView(ev);
    });
  });

  // Render Node Inspector Drawer
  const activeNode = ev.nodes.find((n) => n.id === state.selectedNodeId) || ev.nodes[0];
  const hop = ev.graphAnalysis.hopDistances[activeNode.id] ?? 0;
  document.getElementById('inspector-title').textContent = `${activeNode.code} · ${activeNode.label}`;
  document.getElementById('inspector-sub').textContent = `${activeNode.type} · ${activeNode.subtitle || ''}`;
  document.getElementById('inspector-hop').textContent = `HOP ${hop}`;
  document.getElementById('inspector-ari').textContent = activeNode.id;

  const connectedEdges = ev.edges.filter((e) => e.from === activeNode.id || e.to === activeNode.id);
  const details = [
    ['Entity Type', activeNode.type],
    ['Control Status', activeNode.status || 'ACTIVE'],
    ['Graph Hop Distance', `Hop ${hop} from ${ev.capa.key}`],
    ['Connected Edges', `${connectedEdges.length} Teamwork Graph edge(s)`]
  ];
  if (activeNode.activeVersion) {
    details.push(['Confluence Active Rev', activeNode.activeVersion]);
    details.push(['CAPA Referenced Rev', ev.capa.sopReferencedVersion || 'None']);
  }
  if (activeNode.unitsShipped) {
    details.push(['Units in Lot', `${activeNode.unitsShipped.toLocaleString('en-US')} units`]);
    details.push(['Distribution', activeNode.distributionStatus]);
  }

  document.getElementById('inspector-details').innerHTML = details
    .map(
      ([k, v]) => `
      <li class="detail-row">
        <span style="color:var(--ink-muted);">${esc(k)}</span>
        <strong class="mono" style="font-size:12px;">${esc(v)}</strong>
      </li>
    `
    )
    .join('');

  const findingsEl = document.getElementById('graph-findings');
  if (ev.graphAnalysis.findings.length === 0) {
    findingsEl.innerHTML = `
      <div class="finding-card" style="border-color:var(--emerald-border);background:var(--emerald-soft);color:#065F46;">
        <strong>CLEAN TRACEABILITY:</strong> All Confluence SOP revisions, VoE proofs, and device lot links are current and verified.
      </div>
    `;
  } else {
    findingsEl.innerHTML = ev.graphAnalysis.findings
      .map(
        (f) => `
        <div class="finding-card ${esc(f.severity)}">
          <div class="mono" style="font-size:10.5px;font-weight:700;margin-bottom:2px;">${esc(f.severity)} · ${esc(f.clause)}</div>
          <div>${esc(f.message)}</div>
        </div>
      `
      )
      .join('');
  }
}

function renderGateView(ev) {
  document.getElementById('gate-headline-sub').textContent = ev.compliance.gateHeadline;
  const verdictPill = document.getElementById('gate-verdict-pill');
  verdictPill.textContent = `${ev.compliance.gateDecision} · ${ev.compliance.score}/100 (Grade ${ev.compliance.grade})`;
  verdictPill.className = `pill ${pillClassForGate(ev.compliance.gateDecision)}`;

  document.getElementById('clause-tbody').innerHTML = ev.compliance.clauses
    .map((c) => {
      const pct = Math.round((c.earned / c.weight) * 100);
      const fillClass = c.status === 'FAIL' ? 'fail' : c.status === 'WARN' ? 'warn' : '';
      return `
        <tr>
          <td class="mono" style="font-weight:700;white-space:nowrap;">${esc(c.clause)}</td>
          <td><strong>${esc(c.title)}</strong><div style="font-size:11px;color:var(--ink-muted);">${esc(c.standard)}</div></td>
          <td><span class="pill ${pillClassForStatus(c.status)}">${esc(c.status)}</span></td>
          <td class="mono" style="white-space:nowrap;">
            ${c.earned}/${c.weight}
            <div class="score-bar-track"><div class="score-bar-fill ${fillClass}" style="width:${pct}%"></div></div>
          </td>
          <td style="color:var(--ink-secondary);">${esc(c.detail)}</td>
        </tr>
      `;
    })
    .join('');

  document.getElementById('case-site-sub').textContent = `${ev.capa.site} · ${ev.capa.fdaClass}`;
  document.getElementById('case-metadata-list').innerHTML = [
    ['CAPA Key', ev.capa.key],
    ['Device Family', ev.capa.deviceFamily],
    ['FDA Classification', ev.capa.fdaClass],
    ['CAPA Owner', ev.capa.owner],
    ['Event Awareness Date', ev.capa.eventAwareDate.slice(0, 10)],
    ['Affected Lots', (ev.capa.affectedLots || []).join(', ')]
  ]
    .map(
      ([k, v]) => `
      <li class="detail-row">
        <span style="color:var(--ink-muted);">${esc(k)}</span>
        <strong style="text-align:right;">${esc(v)}</strong>
      </li>
    `
    )
    .join('');

  document.getElementById('case-root-cause').innerHTML = `<strong>Root Cause:</strong> ${esc(ev.capa.rootCauseSummary)}`;
  document.getElementById('case-capa-plan').innerHTML = `<strong>CAPA Plan:</strong> ${esc(ev.capa.correctiveActionPlan)}`;

  const remEl = document.getElementById('remediation-list');
  if (ev.compliance.remediationPlan.length === 0) {
    remEl.innerHTML = `<div class="remediation-item" style="border-left-color:var(--emerald);background:var(--emerald-soft);color:#065F46;"><strong>CLEARED FOR RELEASE:</strong> Zero blocking clauses. Ready for FDA inspection archive.</div>`;
  } else {
    remEl.innerHTML = ev.compliance.remediationPlan
      .map(
        (r) => `
        <div class="remediation-item ${esc(r.priority)}">
          <div class="mono" style="font-size:10.5px;font-weight:700;margin-bottom:2px;">${esc(r.priority)} · ${esc(r.clause)}</div>
          <div>${esc(r.action)}</div>
        </div>
      `
      )
      .join('');
  }
}

function renderPart11View(ev) {
  document.getElementById('part11-live-digest').textContent = ev.part11Audit.currentRecordDigest;
  const statusPill = document.getElementById('part11-status-pill');
  statusPill.textContent = ev.part11Audit.status;
  statusPill.className = `pill ${pillClassForStatus(ev.part11Audit.status)}`;

  const tamperBtn = document.getElementById('toggle-tamper-btn');
  const isTampered = Boolean(state.tamperedByScenario.get(ev.id));
  tamperBtn.textContent = isTampered ? 'Restore Verified Baseline' : 'Simulate 1-Byte Record Tamper';
  tamperBtn.className = isTampered ? 'btn btn-danger' : 'btn btn-danger-outline';

  document.getElementById('sig-chain-list').innerHTML = ev.part11Audit.verifiedEntries
    .map(
      (entry) => `
      <div class="sig-card ${esc(entry.status)}">
        <div class="sig-head">
          <div>
            <span class="mono" style="font-weight:700;color:var(--teal-deep);">#${entry.sequence}</span>
            <strong style="margin-left:6px;">${esc(entry.meaningOfSignature)}</strong>
            <span style="color:var(--ink-muted);margin-left:6px;">— ${esc(entry.signerName)} (${esc(entry.signerRole)})</span>
          </div>
          <span class="pill ${pillClassForStatus(entry.status)}">${esc(entry.status)}</span>
        </div>
        <div style="font-size:11.5px;color:var(--ink-muted);">
          Signed UTC: <span class="mono">${esc(entry.signedAtUtc)}</span> · Account: <span class="mono">${esc(entry.signerId)}</span>
        </div>
        <div class="sig-hashes">
          <div class="hash-line" title="${esc(entry.prevHash)}"><strong>prevHash:</strong> ${esc(entry.prevHash.slice(0, 22))}…</div>
          <div class="hash-line" title="${esc(entry.entryHash)}"><strong>entryHash:</strong> ${esc(entry.entryHash.slice(0, 22))}…</div>
          <div class="hash-line" title="${esc(entry.recordDigest)}"><strong>signedDigest:</strong> ${esc(entry.recordDigest.slice(0, 22))}…</div>
          <div class="hash-line" title="${esc(ev.part11Audit.currentRecordDigest)}"><strong>liveDigest:</strong> ${esc(ev.part11Audit.currentRecordDigest.slice(0, 22))}…</div>
        </div>
        ${
          entry.issues.length > 0
            ? `<div style="margin-top:7px;font-size:11.5px;font-weight:700;color:var(--crimson);">BREACH: ${esc(entry.issues.join(' · '))}</div>`
            : ''
        }
      </div>
    `
    )
    .join('');

  const violEl = document.getElementById('part11-violations');
  if (ev.part11Audit.violations.length === 0) {
    violEl.innerHTML = `<div class="finding-card" style="border-color:var(--emerald-border);background:var(--emerald-soft);color:#065F46;"><strong>PART 11 VERIFIED:</strong> SHA-256 chain intact, Author != QA independence confirmed, timestamps monotonic.</div>`;
  } else {
    violEl.innerHTML = ev.part11Audit.violations
      .map(
        (v) => `
        <div class="finding-card ${esc(v.severity)}" style="margin-bottom:6px;">
          <div class="mono" style="font-size:10.5px;font-weight:700;">${esc(v.clause)} · ${esc(v.code)}</div>
          <div>${esc(v.message)}</div>
        </div>
      `
      )
      .join('');
  }
}

function buildSandboxTwgResponse(queryId, ev) {
  const sopNodes = ev.nodes.filter((n) => n.type === 'SOP' || n.type === 'VOE');
  const lotNodes = ev.nodes.filter((n) => n.type === 'DEVICE_LOT');
  const userNodes = ev.nodes.filter((n) => n.type === 'QA_REVIEWER');

  if (queryId === 'curated-user-capa') {
    return {
      data: {
        atlassianUserAssignedJiraWorkItems: {
          edges: [
            {
              node: {
                id: ev.capa.ari,
                key: ev.capa.key,
                title: ev.capa.title,
                status: { name: ev.compliance.gateDecision }
              }
            }
          ],
          pageInfo: { hasNextPage: false, endCursor: null }
        }
      }
    };
  }
  if (queryId === 'graphstore-issue-sop') {
    return {
      data: {
        graphStore: {
          jiraIssueLinkedConfluencePage: {
            edges: sopNodes.map((n) => ({
              node: {
                id: n.id,
                code: n.code,
                title: n.label,
                version: {
                  referenced: ev.capa.sopReferencedVersion,
                  active: n.activeVersion || 'v1.0',
                  status: n.status
                }
              }
            }))
          }
        }
      }
    };
  }
  if (queryId === 'graphstore-user-sop') {
    return {
      data: {
        graphStore: {
          userContributedToConfluencePageInverse: {
            edges: userNodes.map((u) => ({
              node: { id: u.id, name: u.label, role: u.subtitle, status: u.status }
            }))
          }
        }
      }
    };
  }
  return {
    data: {
      graphStore: {
        cypherQueryV2: {
          edges: lotNodes.map((l) => ({
            node: {
              columns: [
                { key: 'c.ari', value: { ari: ev.capa.ari } },
                { key: 's.ari', value: { ari: sopNodes[0]?.id || null } },
                { key: 'l.ari', value: { ari: l.id, code: l.code, unitsShipped: l.unitsShipped } }
              ]
            }
          }))
        }
      }
    }
  };
}

function renderTwgView(ev) {
  const listEl = document.getElementById('twg-query-list');
  listEl.innerHTML = TEAMWORK_GRAPH_QUERIES.map(
    (q) => `
      <button type="button" class="query-item ${q.id === state.activeQueryId ? 'active' : ''}" data-qid="${esc(q.id)}">
        <div class="query-item-title">${esc(q.title)}</div>
        <div class="query-item-ep">${esc(q.endpoint)}</div>
      </button>
    `
  ).join('');

  listEl.querySelectorAll('.query-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeQueryId = btn.dataset.qid;
      state.twgResponse = null;
      renderTwgView(ev);
    });
  });

  const q = TEAMWORK_GRAPH_QUERIES.find((item) => item.id === state.activeQueryId) || TEAMWORK_GRAPH_QUERIES[0];
  document.getElementById('twg-active-title').textContent = q.title;
  document.getElementById('twg-active-meta').textContent = `${q.endpoint}  |  Scopes: ${q.scopeRequired}`;

  const vars = {
    userId: `ari:cloud:identity::user/${ev.capa.ownerAccountId}`,
    issueAri: ev.capa.ari,
    pageAri: ev.nodes.find((n) => n.type === 'SOP')?.id || '',
    capaAri: ev.capa.ari,
    first: 25
  };

  document.getElementById('twg-query-code').textContent =
    `${q.query}\n\n# Variables\n${JSON.stringify(vars, null, 2)}`;

  const respPayload = state.twgResponse || buildSandboxTwgResponse(q.id, ev);
  document.getElementById('twg-response-code').textContent = JSON.stringify(respPayload, null, 2);
  document.getElementById('manifest-preview').textContent = MANIFEST_YML;
}

function renderDossierView(ev) {
  const mdBtn = document.getElementById('dossier-mode-md');
  const adfBtn = document.getElementById('dossier-mode-adf');
  mdBtn.className = state.dossierMode === 'md' ? 'btn btn-primary' : 'btn';
  adfBtn.className = state.dossierMode === 'adf' ? 'btn btn-primary' : 'btn';

  const output = document.getElementById('dossier-output');
  output.textContent =
    state.dossierMode === 'md'
      ? ev.dossier.markdown
      : JSON.stringify(ev.dossier.adf, null, 2);
}

function renderAll() {
  const ev = getActiveEvaluation();
  renderScenarioBar();
  renderKpis(ev);
  renderGraphView(ev);
  renderGateView(ev);
  renderPart11View(ev);
  renderTwgView(ev);
  renderDossierView(ev);
}

function wireEvents() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const active = b.dataset.tab === state.activeTab;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.view-panel').forEach((p) => {
        p.classList.toggle('active', p.id === state.activeTab);
      });
    });
  });

  const toggleTamper = () => {
    const id = state.activeScenarioId;
    const next = !Boolean(state.tamperedByScenario.get(id));
    state.tamperedByScenario.set(id, next);
    renderAll();
    showToast(
      next
        ? '1-byte silent mutation injected — 21 CFR Part 11 SHA-256 chain BROKEN!'
        : 'Verified CAPA baseline restored — SHA-256 digest matches.'
    );
  };

  document.getElementById('toggle-tamper-btn').addEventListener('click', toggleTamper);
  document.getElementById('restore-tamper-banner-btn').addEventListener('click', () => {
    state.tamperedByScenario.set(state.activeScenarioId, false);
    renderAll();
    showToast('Verified CAPA baseline restored.');
  });

  document.getElementById('reset-ledger-btn').addEventListener('click', async () => {
    const base = JSON.parse(JSON.stringify(getScenarioById(state.activeScenarioId)));
    state.scenarios.set(base.id, base);
    state.tamperedByScenario.set(base.id, false);
    if (hasForgeBridge()) {
      await invokeForge('resetSignatures', { scenarioId: base.id }).catch(() => null);
    }
    renderAll();
    showToast(`Reset ${base.capa.key} 21 CFR Part 11 ledger to baseline.`);
  });

  document.getElementById('sign-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const sc = state.scenarios.get(state.activeScenarioId);
    const meaning = document.getElementById('sig-meaning').value;
    const signerName = document.getElementById('sig-name').value.trim();
    const signerRole = document.getElementById('sig-role').value.trim();
    const signerId = document.getElementById('sig-account').value.trim();

    const prevHash =
      sc.signatures.length > 0 ? sc.signatures[sc.signatures.length - 1].entryHash : '0'.repeat(64);
    const recordDigest = computeRecordDigest(sc.capa);
    const entry = createPart11SignatureEntry({
      sequence: sc.signatures.length + 1,
      meaningOfSignature: meaning,
      signerId,
      signerName,
      signerRole,
      signedAtUtc: new Date().toISOString(),
      recordDigest,
      prevHash
    });

    sc.signatures.push(entry);
    state.tamperedByScenario.set(sc.id, false);
    if (hasForgeBridge()) {
      await invokeForge('recordESignature', {
        scenarioId: sc.id,
        meaningOfSignature: meaning,
        signerId,
        signerName,
        signerRole
      }).catch(() => null);
    }
    renderAll();
    showToast(`Appended SHA-256 signature #${entry.sequence} (${meaning}) to ${sc.capa.key}.`);
  });

  document.getElementById('run-twg-btn').addEventListener('click', async () => {
    const ev = getActiveEvaluation();
    if (hasForgeBridge()) {
      const live = await invokeForge('queryTeamworkGraph', {
        queryId: state.activeQueryId,
        scenarioId: ev.id
      }).catch(() => null);
      if (live) {
        state.twgResponse = live;
        document.getElementById('twg-mode-pill').textContent = live.mode;
        renderTwgView(ev);
        showToast(`Teamwork Graph query executed (${live.latencyMs}ms).`);
        return;
      }
    }
    state.twgResponse = {
      mode: 'TEAMWORK_GRAPH_SANDBOX_ARI_TRACE',
      latencyMs: 14,
      ...buildSandboxTwgResponse(state.activeQueryId, ev)
    };
    document.getElementById('twg-mode-pill').textContent = 'EXECUTED (14ms)';
    renderTwgView(ev);
    showToast('Executed Teamwork Graph ARI query.');
  });

  document.getElementById('dossier-mode-md').addEventListener('click', () => {
    state.dossierMode = 'md';
    renderDossierView(getActiveEvaluation());
  });
  document.getElementById('dossier-mode-adf').addEventListener('click', () => {
    state.dossierMode = 'adf';
    renderDossierView(getActiveEvaluation());
  });

  document.getElementById('copy-dossier-btn').addEventListener('click', async () => {
    const text = document.getElementById('dossier-output').textContent;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Copied FDA Dossier to clipboard.');
    } catch {
      showToast('Dossier ready in viewer (clipboard restricted in headless frame).');
    }
  });

  document.getElementById('download-dossier-btn').addEventListener('click', () => {
    const ev = getActiveEvaluation();
    const isMd = state.dossierMode === 'md';
    const content = isMd ? ev.dossier.markdown : JSON.stringify(ev.dossier.adf, null, 2);
    const blob = new Blob([content], { type: isMd ? 'text/markdown' : 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ev.capa.key.toLowerCase()}-${isMd ? 'fda-dossier.md' : 'jira-adf.json'}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${a.download}`);
  });

  document.getElementById('post-jira-btn').addEventListener('click', async () => {
    const ev = getActiveEvaluation();
    if (hasForgeBridge()) {
      const res = await invokeForge('postJiraDossier', {
        scenarioId: ev.id,
        issueKey: state.liveIssueKey
      }).catch(() => null);
      if (res?.posted) {
        showToast(`Posted ADF DHF Matrix to Jira ${state.liveIssueKey} (comment #${res.commentId}).`);
        return;
      }
    }
    showToast(`ADF v1 DHF Traceability Matrix prepared for ${ev.capa.key} (install on Jira to post comment live).`);
  });
}

async function boot() {
  wireEvents();
  if (hasForgeBridge()) {
    state.runtimeMode = 'FORGE';
    document.getElementById('runtime-badge').textContent = 'Forge Hosted Live';
    const dash = await invokeForge('getDashboardState').catch(() => null);
    if (dash?.evaluations) {
      state.liveIssueKey = dash.context?.issueKey || null;
      dash.evaluations.forEach((ev) => {
        const sc = state.scenarios.get(ev.id);
        if (sc && Array.isArray(ev.signatures)) {
          sc.signatures = ev.signatures;
        }
      });
    }
  } else {
    state.runtimeMode = 'SANDBOX';
    document.getElementById('runtime-badge').textContent = 'Interactive Sandbox';
  }
  renderAll();
}

boot();
