/**
 * Renders the 1200x675 editorial clinical cover graphic (media/cover_1200x675.png)
 * via Headless Chrome from self-contained HTML + SVG (0 external fonts/CDNs).
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const mediaDir = path.join(root, 'media');
fs.mkdirSync(mediaDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const tmpHtml = path.join(root, '.tmp-cover.html');
const outPng = path.join(mediaDir, 'cover_1200x675.png');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 675px;
    overflow: hidden;
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif;
    background: linear-gradient(135deg, #FFFFFF 0%, #F0F7F8 58%, #E3F4F2 100%);
    color: #0F172A;
    position: relative;
  }
  .grid-bg {
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(to right, rgba(13, 148, 136, 0.06) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(13, 148, 136, 0.06) 1px, transparent 1px);
    background-size: 36px 36px;
  }
  .wrap {
    position: relative;
    z-index: 2;
    display: grid;
    grid-template-columns: 1.08fr 0.92fr;
    gap: 34px;
    height: 100%;
    padding: 48px 54px;
    align-items: center;
  }
  .badges {
    display: flex;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 22px;
  }
  .pill {
    padding: 6px 13px;
    border-radius: 999px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.02em;
    border: 1px solid #99F6E4;
    background: #E6F7F5;
    color: #0F766E;
  }
  .pill.dark {
    background: #0F172A;
    border-color: #0F172A;
    color: #FFFFFF;
  }
  .pill.green {
    background: #ECFDF5;
    border-color: #A7F3D0;
    color: #047857;
  }
  .brand-row {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
  }
  .title {
    font-size: 58px;
    font-weight: 800;
    letter-spacing: -0.03em;
    line-height: 1.03;
    color: #0F172A;
  }
  .title span {
    color: #0D9488;
  }
  .subtitle {
    font-size: 21px;
    line-height: 1.42;
    color: #334155;
    margin: 16px 0 28px;
    font-weight: 500;
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  .metric {
    background: #FFFFFF;
    border: 1.5px solid #D5E3E8;
    border-radius: 12px;
    padding: 14px 15px;
    box-shadow: 0 6px 20px rgba(15, 23, 42, 0.05);
  }
  .metric-val {
    font-family: "Cascadia Mono", Consolas, monospace;
    font-size: 22px;
    font-weight: 800;
    color: #0F766E;
  }
  .metric-lbl {
    margin-top: 4px;
    font-size: 12.5px;
    font-weight: 600;
    color: #475569;
  }
  .panel {
    background: #FFFFFF;
    border: 1.5px solid #CBE0E5;
    border-radius: 18px;
    padding: 22px;
    box-shadow: 0 20px 50px rgba(15, 23, 42, 0.1);
  }
  .panel-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 14px;
    padding-bottom: 12px;
    border-bottom: 1px solid #E5EFF2;
  }
  .panel-title {
    font-size: 14px;
    font-weight: 800;
    color: #0F172A;
  }
  .hold-tag {
    background: #FEF2F2;
    color: #DC2626;
    border: 1px solid #FECACA;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 800;
    font-family: "Cascadia Mono", Consolas, monospace;
  }
  .hash-strip {
    margin-top: 14px;
    background: #0F172A;
    color: #E2E8F0;
    border-radius: 10px;
    padding: 12px 14px;
    font-family: "Cascadia Mono", Consolas, monospace;
    font-size: 10.6px;
    line-height: 1.65;
    white-space: nowrap;
  }
  .hash-strip .ok { color: #34D399; font-weight: 700; }
  .hash-strip .warn { color: #F87171; font-weight: 700; }
</style>
</head>
<body>
  <div class="grid-bg"></div>
  <div class="wrap">
    <div>
      <div class="badges">
        <span class="pill dark">CODEGEIST 2026</span>
        <span class="pill">SPECIALIZED INDUSTRIES</span>
        <span class="pill green">RUNS ON ATLASSIAN · 0 EGRESS</span>
      </div>
      <div class="brand-row">
        <svg width="64" height="64" viewBox="0 0 64 64">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0F766E"/><stop offset="100%" stop-color="#0D9488"/></linearGradient></defs>
          <rect x="2" y="2" width="60" height="60" rx="15" fill="url(#g)"/>
          <path d="M14 33h9l4-12 7 24 5-14h11" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="14" cy="33" r="3.4" fill="#99F6E4"/>
          <circle cx="50" cy="31" r="3.4" fill="#99F6E4"/>
        </svg>
        <div class="title">BioTrace <span>CAPA</span></div>
      </div>
      <p class="subtitle">
        FDA 21 CFR Part 11 &amp; ISO 13485 CAPA Change-Control, Design History File Traceability &amp; <strong>Atlassian Teamwork Graph</strong> Regulatory Control Tower
      </p>
      <div class="metrics">
        <div class="metric">
          <div class="metric-val">10 Scopes</div>
          <div class="metric-lbl">Teamwork Graph API</div>
        </div>
        <div class="metric">
          <div class="metric-val">SHA-256</div>
          <div class="metric-lbl">Part 11 Tamper Chain</div>
        </div>
        <div class="metric">
          <div class="metric-val">7 Clauses</div>
          <div class="metric-lbl">FDA · ISO · IEC Gate</div>
        </div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-top">
        <div class="panel-title">Teamwork Graph Lineage · CAPA-402</div>
        <div class="hold-tag">FDA_RECALL_HOLD</div>
      </div>
      <svg viewBox="0 0 460 285" width="100%" style="display:block;">
        <defs>
          <marker id="at" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L10 5 L0 9 z" fill="#0D9488"/>
          </marker>
          <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 1 L10 5 L0 9 z" fill="#DC2626"/>
          </marker>
        </defs>

        <!-- Edges -->
        <path d="M138 140 C168 140, 168 62, 198 62" fill="none" stroke="#DC2626" stroke-width="2.6" stroke-dasharray="7 5" marker-end="url(#ar)"/>
        <path d="M138 140 C168 140, 168 214, 198 214" fill="none" stroke="#DC2626" stroke-width="2.6" stroke-dasharray="7 5" marker-end="url(#ar)"/>
        <path d="M326 62 C346 62, 346 82, 360 82" fill="none" stroke="#0D9488" stroke-width="2.2" marker-end="url(#at)"/>
        <path d="M326 62 C346 62, 346 184, 360 184" fill="none" stroke="#0D9488" stroke-width="2.2" marker-end="url(#at)"/>

        <!-- Edge callouts -->
        <rect x="135" y="76" width="66" height="19" rx="9" fill="#FEF2F2" stroke="#FCA5A5"/>
        <text x="168" y="89" text-anchor="middle" font-size="9.5" font-weight="800" fill="#B91C1C">STALE v2.1</text>
        <rect x="132" y="186" width="72" height="19" rx="9" fill="#FEF2F2" stroke="#FCA5A5"/>
        <text x="168" y="199" text-anchor="middle" font-size="9.5" font-weight="800" fill="#B91C1C">NO VoE</text>

        <!-- Layer 0: CAPA -->
        <rect x="8" y="96" width="130" height="88" rx="11" fill="#F6FCFB" stroke="#0D9488" stroke-width="2.2"/>
        <rect x="8" y="96" width="6" height="88" rx="3" fill="#DC2626"/>
        <text x="22" y="120" font-family="Cascadia Mono, Consolas, monospace" font-size="11" font-weight="800" fill="#DC2626">CAPA-402</text>
        <text x="22" y="140" font-size="12" font-weight="800" fill="#0F172A">Infusion Pump</text>
        <text x="22" y="156" font-size="11" font-weight="600" fill="#475569">Firmware Drift</text>
        <text x="22" y="173" font-size="9.5" font-weight="700" fill="#B91C1C">MDR 38d Overdue</text>

        <!-- Layer 1: SOP & VoE -->
        <rect x="200" y="20" width="126" height="84" rx="11" fill="#FFFFFF" stroke="#CBD9DF" stroke-width="1.5"/>
        <rect x="200" y="20" width="6" height="84" rx="3" fill="#0284C7"/>
        <text x="214" y="42" font-family="Cascadia Mono, Consolas, monospace" font-size="10.5" font-weight="800" fill="#0284C7">SOP-FW-118</text>
        <text x="214" y="60" font-size="11.5" font-weight="700" fill="#0F172A">OQ Protocol</text>
        <text x="214" y="76" font-size="10" fill="#DC2626" font-weight="700">Ref v2.1 vs v2.4</text>
        <text x="214" y="92" font-size="9.5" fill="#64748B">Confluence Page</text>

        <rect x="200" y="172" width="126" height="84" rx="11" fill="#FFFFFF" stroke="#FECACA" stroke-width="1.5"/>
        <rect x="200" y="172" width="6" height="84" rx="3" fill="#DC2626"/>
        <text x="214" y="194" font-family="Cascadia Mono, Consolas, monospace" font-size="10.5" font-weight="800" fill="#DC2626">VOE-402</text>
        <text x="214" y="212" font-size="11.5" font-weight="700" fill="#0F172A">Bolus VoE</text>
        <text x="214" y="228" font-size="10" fill="#DC2626" font-weight="700">Missing Proof</text>
        <text x="214" y="244" font-size="9.5" fill="#64748B">ISO 13485 §8.5.2</text>

        <!-- Layer 2: Lots -->
        <rect x="362" y="44" width="92" height="76" rx="10" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.5"/>
        <rect x="362" y="44" width="5" height="76" rx="2.5" fill="#7C3AED"/>
        <text x="373" y="65" font-family="Cascadia Mono, Consolas, monospace" font-size="9.5" font-weight="800" fill="#7C3AED">LOT-IV904</text>
        <text x="373" y="84" font-size="12" font-weight="800" fill="#0F172A">1,420</text>
        <text x="373" y="100" font-size="9.5" fill="#64748B">ICU Units</text>

        <rect x="362" y="146" width="92" height="76" rx="10" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.5"/>
        <rect x="362" y="146" width="5" height="76" rx="2.5" fill="#7C3AED"/>
        <text x="373" y="167" font-family="Cascadia Mono, Consolas, monospace" font-size="9.5" font-weight="800" fill="#7C3AED">LOT-IV905</text>
        <text x="373" y="186" font-size="12" font-weight="800" fill="#0F172A">860</text>
        <text x="373" y="202" font-size="9.5" fill="#64748B">Oncology</text>
      </svg>

      <div class="hash-strip">
        <div><span class="ok">✓ Teamwork Graph:</span> requestTeamworkGraph("/graphql/twg")</div>
        <div><span class="warn">✕ Blast Radius:</span> 2,280 Units · SOP v2.1→v2.4 · MDR +8d</div>
        <div><span class="ok">✓ Part 11 Chain:</span> SHA-256 Digest · Author ≠ QA Enforced</div>
      </div>
    </div>
  </div>
</body>
</html>`;

fs.writeFileSync(tmpHtml, html, 'utf8');

const proc = spawn(
  CHROME_PATH,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--hide-scrollbars',
    '--window-size=1200,675',
    `--screenshot=${outPng}`,
    `file:///${tmpHtml.replace(/\\/g, '/')}`
  ],
  { stdio: 'inherit' }
);

proc.on('exit', (code) => {
  fs.rmSync(tmpHtml, { force: true });
  if (code !== 0) {
    console.error('Cover render failed:', code);
    process.exit(code);
  }
  console.log('Rendered cover graphic ->', outPng);
});
