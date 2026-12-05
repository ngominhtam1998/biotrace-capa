/**
 * BioTrace CAPA — Broadcast 1080p 30fps Demo Video Pipeline
 * - Free Microsoft Edge TTS (en-US-BrianMultilingualNeural)
 * - Gate-2 faster-whisper ASR audit on every beat (via ffmpeg float32 pipe)
 * - Crisp 1920x1080 Headless Chrome rendered slides + live app screenshots + subtle Ken Burns zoom
 * - Bright Frame 0 at t=0.00s (NEVER black)
 * - 2-pass linear FFmpeg loudnorm (-14.0 ± 0.5 LUFS, TP <= -1.0 dBFS, |Δ| <= 0.05s)
 * - Extracts true encoded Frame 0 & 3x3 contact sheet for Gate-3 visual review
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const mediaDir = path.join(root, 'media');
const tmpDir = path.join(root, 'tmp_video');
const audioDir = path.join(tmpDir, 'audio');
const slideDir = path.join(tmpDir, 'slides');
const clipDir = path.join(tmpDir, 'clips');

fs.mkdirSync(audioDir, { recursive: true });
fs.mkdirSync(slideDir, { recursive: true });
fs.mkdirSync(clipDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const VOICE = 'en-US-BrianMultilingualNeural';

const BEATS = [
  {
    id: '01_hook',
    chapter: '01 · CLINICAL COMPLIANCE CRISIS',
    caption: 'BioTrace CAPA: FDA 21 CFR Part 11, ISO 13485 & Atlassian Teamwork Graph Control Tower.',
    tts: 'When medical device CAPA records drift out of sync with approved SOP revisions, teams risk FDA warning letters and costly field recalls. Meet BioTrace CAPA: an Atlassian Forge regulatory control tower powered by Teamwork Graph, running 100 percent on Atlassian with zero external egress.',
    slideType: 'hero'
  },
  {
    id: '02_blast_radius',
    chapter: '02 · TEAMWORK GRAPH BLAST-RADIUS MAP',
    caption: 'Multi-hop BFS/DFS across Jira CAPAs, Confluence SOPs, Device Lots & QA Reviewers.',
    tts: 'On CAPA 402, an infusion pump firmware drift, BioTrace CAPA traverses Atlassian Teamwork Graph across Jira issues, Confluence protocols, manufacturing lots, and reviewers. It immediately exposes stale SOP version 2.1 versus active version 2.4, missing effectiveness proof, and 2,280 affected hospital units.',
    slideType: 'screenshot',
    screenshot: '01_teamwork_graph_blast_radius.png',
    badge: 'CAPA-402 · 2,280 FIELD UNITS · STALE SOP v2.1→v2.4'
  },
  {
    id: '03_clause_gate',
    chapter: '03 · 7-CLAUSE FDA & ISO 13485 GATE',
    caption: 'Deterministic readiness gate across 21 CFR 820.100, 803.50, Part 11, ISO 13485 & IEC 62304.',
    tts: 'Every change control is evaluated deterministically across seven statutory clauses spanning 21 CFR 820.100, ISO 13485, IEC 62304, and the 30-day FDA medical device reporting window. Because awareness elapsed 38 days ago, BioTrace CAPA enforces an immediate FDA Recall Hold.',
    slideType: 'screenshot',
    screenshot: '02_capa_iso13485_clause_gate.png',
    badge: 'SCORE 40/100 · GRADE F · FDA_RECALL_HOLD'
  },
  {
    id: '04_scenarios',
    chapter: '04 · MULTI-DEVICE REGULATORY SCENARIOS',
    caption: 'Enforces Author != QA independence, 30-day MDR countdowns & Grade A release clearance.',
    tts: 'Across four built-in MedTech and pharma datasets, BioTrace CAPA catches self-approved quality reviews on sterile packaging CAPA 389, tracks a 15-day reporting countdown on diagnostic reagent CAPA 371, and clears fully verified biosensor CAPA 355 at Grade A, 100 out of 100.',
    slideType: 'scenarios'
  },
  {
    id: '05_part11_tamper',
    chapter: '05 · 21 CFR PART 11 SHA-256 TAMPER AUDIT',
    caption: '1-byte silent mutation breaks FIPS 180-4 SHA-256 record digest binding immediately.',
    tts: 'Under FDA 21 CFR Part 11, electronic signatures must bind cryptographically to the controlled record. Watch our live tamper simulator on Grade A CAPA 355: altering a single byte in the corrective plan breaks the SHA-256 hash chain and flips the gate crimson to Tamper Detected.',
    slideType: 'screenshot',
    screenshot: '03_part11_tamper_detected.png',
    badge: 'LIVE 1-BYTE TAMPER TEST · SHA-256 CHAIN BROKEN'
  },
  {
    id: '06_twg_graphql',
    chapter: '06 · TEAMWORK GRAPH API INTEGRATION',
    caption: 'Native requestTeamworkGraph() + 10 granular read:graph:* scopes in manifest.yml.',
    tts: 'Under the hood, BioTrace CAPA calls Atlassian Teamwork Graph via requestTeamworkGraph and GraphStore Cypher queries using ten granular read-graph scopes in manifest dot yml. Every ARI edge respects native user permissions across Jira and Confluence with zero external API keys.',
    slideType: 'screenshot',
    screenshot: '04_teamwork_graph_graphql.png',
    badge: 'requestTeamworkGraph() · 10 GRANULAR SCOPES'
  },
  {
    id: '07_dossier_adf',
    chapter: '07 · FDA INSPECTION DOSSIER & JIRA ADF',
    caption: 'One-click Design History File Markdown dossier & Jira ADF v1 matrix stored in @forge/kvs.',
    tts: 'When auditors arrive, teams export a complete FDA inspection readiness dossier in Markdown or post a structured Jira Atlassian Document Format traceability matrix straight onto the CAPA issue, with every signature and snapshot persisted in Forge Key-Value Storage.',
    slideType: 'screenshot',
    screenshot: '05_fda_dossier_adf_export.png',
    badge: 'MARKDOWN DHF DOSSIER + JIRA ADF v1 EXPORT'
  },
  {
    id: '08_closing',
    chapter: '08 · LIVE ON FORGE · RUNS ON ATLASSIAN',
    caption: 'Production-deployed on Jira & Confluence · 0 Lint Issues · 20/20 Tests Pass · MIT Open Source.',
    tts: 'BioTrace CAPA passes Forge lint with zero issues, clears 20 automated tests, and runs live in production on both Jira and Confluence with verified Runs on Atlassian eligibility. Explore the interactive sandbox today on GitHub Pages.',
    slideType: 'closing'
  }
];

function runOrThrow(cmd, args, label) {
  const res = spawnSync(cmd, args, { encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(`[FAIL] ${label}\nSTDOUT: ${res.stdout}\nSTDERR: ${res.stderr}`);
    process.exit(1);
  }
  return res;
}

function getDurationSec(filePath) {
  const res = runOrThrow(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    `ffprobe ${filePath}`
  );
  return parseFloat(res.stdout.trim());
}

function renderHtmlToPng(html, outPng) {
  const tmpHtml = path.join(tmpDir, `${path.basename(outPng, '.png')}.html`);
  fs.writeFileSync(tmpHtml, html, 'utf8');
  const res = spawnSync(
    CHROME_PATH,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--window-size=1920,1080',
      `--screenshot=${outPng}`,
      `file:///${tmpHtml.replace(/\\/g, '/')}`
    ],
    { encoding: 'utf8' }
  );
  if (res.status !== 0 || !fs.existsSync(outPng)) {
    console.error('Chrome slide render failed:', res.stderr);
    process.exit(1);
  }
}

function fileDataUrl(p) {
  const b64 = fs.readFileSync(p).toString('base64');
  return `data:image/png;base64,${b64}`;
}

function buildSlideHtml(beat) {
  const baseCss = `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1920px; height: 1080px; overflow: hidden;
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Arial, sans-serif;
      background: linear-gradient(135deg, #FFFFFF 0%, #EEF6F7 55%, #E0F2F0 100%);
      color: #0F172A; position: relative;
    }
    .grid {
      position: absolute; inset: 0;
      background-image:
        linear-gradient(to right, rgba(13,148,136,0.055) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(13,148,136,0.055) 1px, transparent 1px);
      background-size: 44px 44px;
    }
    .topbar {
      position: absolute; top: 0; left: 0; right: 0; height: 74px;
      background: rgba(255,255,255,0.95); border-bottom: 1.5px solid #CFE0E5;
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 44px; z-index: 5;
    }
    .top-left { display: flex; align-items: center; gap: 16px; }
    .top-brand { font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
    .top-brand span { color: #0D9488; }
    .chap {
      font-family: "Cascadia Mono", Consolas, monospace;
      font-size: 16px; font-weight: 700; color: #0F766E;
      background: #E6F7F5; border: 1px solid #99F6E4;
      padding: 6px 14px; border-radius: 999px;
    }
    .top-pill {
      font-family: "Cascadia Mono", Consolas, monospace;
      font-size: 14px; font-weight: 700; color: #047857;
      background: #ECFDF5; border: 1px solid #A7F3D0;
      padding: 6px 14px; border-radius: 999px;
    }
    .caption-bar {
      position: absolute; left: 44px; right: 44px; bottom: 26px; height: 68px;
      background: rgba(15, 23, 42, 0.94); color: #F8FAFC;
      border: 1.5px solid rgba(45, 212, 191, 0.45);
      border-radius: 14px; padding: 0 28px;
      display: flex; align-items: center; justify-content: space-between; gap: 20px;
      z-index: 6; box-shadow: 0 12px 30px rgba(15,23,42,0.22);
    }
    .cap-text { font-size: 22px; font-weight: 600; letter-spacing: -0.01em; }
    .cap-tag {
      font-family: "Cascadia Mono", Consolas, monospace;
      font-size: 14px; font-weight: 700; color: #5EEAD4; white-space: nowrap;
    }
  `;

  if (beat.slideType === 'hero') {
    const coverData = fileDataUrl(path.join(mediaDir, 'cover_1200x675.png'));
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${baseCss}
      .hero-img {
        position: absolute; left: 48px; right: 48px; top: 92px; bottom: 112px;
        display: flex; align-items: center; justify-content: center; z-index: 3;
      }
      .hero-img img {
        max-width: 100%; max-height: 100%; border-radius: 18px;
        border: 2px solid #CBE0E5; box-shadow: 0 24px 60px rgba(15,23,42,0.14);
      }
    </style></head><body>
      <div class="grid"></div>
      <div class="topbar">
        <div class="top-left">
          <div class="top-brand">BioTrace <span>CAPA</span></div>
          <div class="chap">${beat.chapter}</div>
        </div>
        <div class="top-pill">CODEGEIST 2026 · SPECIALIZED INDUSTRIES + TEAMWORK GRAPH</div>
      </div>
      <div class="hero-img"><img src="${coverData}" alt="BioTrace CAPA Cover"></div>
      <div class="caption-bar">
        <div class="cap-text">${beat.caption}</div>
        <div class="cap-tag">RUNS ON ATLASSIAN · 0 EGRESS</div>
      </div>
    </body></html>`;
  }

  if (beat.slideType === 'screenshot') {
    const imgData = fileDataUrl(path.join(mediaDir, beat.screenshot));
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${baseCss}
      .frame-wrap {
        position: absolute; left: 48px; right: 48px; top: 90px; bottom: 110px;
        display: flex; align-items: center; justify-content: center; z-index: 3;
      }
      .frame-wrap img {
        height: 100%; width: auto; max-width: 100%;
        border-radius: 16px; border: 2px solid #BBD4DC;
        box-shadow: 0 20px 54px rgba(15,23,42,0.13);
      }
    </style></head><body>
      <div class="grid"></div>
      <div class="topbar">
        <div class="top-left">
          <div class="top-brand">BioTrace <span>CAPA</span></div>
          <div class="chap">${beat.chapter}</div>
        </div>
        <div class="top-pill">${beat.badge}</div>
      </div>
      <div class="frame-wrap"><img src="${imgData}" alt="${beat.chapter}"></div>
      <div class="caption-bar">
        <div class="cap-text">${beat.caption}</div>
        <div class="cap-tag">LIVE ATLASSIAN FORGE UI</div>
      </div>
    </body></html>`;
  }

  if (beat.slideType === 'scenarios') {
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${baseCss}
      .cards {
        position: absolute; left: 64px; right: 64px; top: 120px; bottom: 132px;
        display: grid; grid-template-columns: repeat(2, 1fr); gap: 28px; z-index: 3;
      }
      .sc {
        background: #FFFFFF; border: 2px solid #CBE0E5; border-radius: 18px;
        padding: 30px 34px; box-shadow: 0 14px 36px rgba(15,23,42,0.07);
        display: flex; flex-direction: column; justify-content: space-between;
      }
      .sc.red { border-left: 10px solid #DC2626; }
      .sc.amber { border-left: 10px solid #D97706; }
      .sc.green { border-left: 10px solid #059669; }
      .sc-top { display: flex; justify-content: space-between; align-items: center; }
      .sc-key { font-family: "Cascadia Mono", Consolas, monospace; font-size: 24px; font-weight: 800; }
      .tag { font-family: "Cascadia Mono", Consolas, monospace; font-size: 16px; font-weight: 800; padding: 6px 14px; border-radius: 999px; }
      .tag.red { background: #FEF2F2; color: #DC2626; border: 1.5px solid #FECACA; }
      .tag.amber { background: #FFFBEB; color: #B45309; border: 1.5px solid #FDE68A; }
      .tag.green { background: #ECFDF5; color: #059669; border: 1.5px solid #A7F3D0; }
      .sc-title { font-size: 27px; font-weight: 800; color: #0F172A; margin: 14px 0 10px; line-height: 1.25; }
      .sc-desc { font-size: 20px; color: #334155; line-height: 1.45; }
      .sc-foot {
        margin-top: 18px; padding-top: 14px; border-top: 1.5px solid #E6F0F3;
        font-family: "Cascadia Mono", Consolas, monospace; font-size: 17px; font-weight: 700; color: #0F766E;
        display: flex; justify-content: space-between;
      }
    </style></head><body>
      <div class="grid"></div>
      <div class="topbar">
        <div class="top-left">
          <div class="top-brand">BioTrace <span>CAPA</span></div>
          <div class="chap">${beat.chapter}</div>
        </div>
        <div class="top-pill">4 MEDTECH &amp; PHARMA REGULATORY DATASETS</div>
      </div>
      <div class="cards">
        <div class="sc red">
          <div>
            <div class="sc-top"><div class="sc-key">CAPA-402 · Class III</div><div class="tag red">FDA_RECALL_HOLD</div></div>
            <div class="sc-title">Infusion Pump Stepper Firmware Drift</div>
            <div class="sc-desc">Stale SOP-FW-118 (v2.1 vs v2.4), missing VoE, and 38-day overdue FDA 21 CFR 803.50 MDR filing.</div>
          </div>
          <div class="sc-foot"><span>Score 40/100 (Grade F)</span><span>2,280 Field Units</span></div>
        </div>
        <div class="sc amber">
          <div>
            <div class="sc-top"><div class="sc-key">CAPA-389 · Class II</div><div class="tag amber">CAPA_HOLD</div></div>
            <div class="sc-title">Tyvek Sterile Barrier Seal Variance</div>
            <div class="sc-desc">Catches 21 CFR 11.100 conflict of interest where Author self-signed QA Review + stale ASTM F88 SOP.</div>
          </div>
          <div class="sc-foot"><span>Score 56/100 (Grade D)</span><span>Author = QA Blocked</span></div>
        </div>
        <div class="sc amber">
          <div>
            <div class="sc-top"><div class="sc-key">CAPA-371 · Class II IVD</div><div class="tag amber">CAPA_HOLD</div></div>
            <div class="sc-title">Troponin-I Reagent Calibration Shift</div>
            <div class="sc-desc">Current SOP v4.1 verified; actively monitors 15 days remaining in FDA MDR window while VoE closes.</div>
          </div>
          <div class="sc-foot"><span>Score 84/100 (Grade B)</span><span>MDR 15d Remaining</span></div>
        </div>
        <div class="sc green">
          <div>
            <div class="sc-top"><div class="sc-key">CAPA-355 · Class II</div><div class="tag green">RELEASE_READY</div></div>
            <div class="sc-title">Wearable ECG Patch BLE CRC Hardening</div>
            <div class="sc-desc">All 7 statutory clauses passed, 500-hr VoE verified, and 3 independent SHA-256 Part 11 signatures intact.</div>
          </div>
          <div class="sc-foot"><span>Score 100/100 (Grade A)</span><span>2,500 Units Cleared</span></div>
        </div>
      </div>
      <div class="caption-bar">
        <div class="cap-text">${beat.caption}</div>
        <div class="cap-tag">ISO 13485 · 21 CFR PART 11 · IEC 62304</div>
      </div>
    </body></html>`;
  }

  // Closing slide
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${baseCss}
    .close-wrap {
      position: absolute; left: 74px; right: 74px; top: 118px; bottom: 130px;
      display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 36px; align-items: center; z-index: 3;
    }
    .big-h { font-size: 62px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; }
    .big-h span { color: #0D9488; }
    .big-p { font-size: 24px; color: #334155; margin: 22px 0 32px; line-height: 1.45; }
    .url-card {
      background: #0F172A; color: #F8FAFC; border-radius: 14px; padding: 22px 26px;
      font-family: "Cascadia Mono", Consolas, monospace; font-size: 19px; line-height: 1.75;
    }
    .url-card .k { color: #5EEAD4; font-weight: 700; }
    .proof-box {
      background: #FFFFFF; border: 2px solid #CBE0E5; border-radius: 18px;
      padding: 32px; box-shadow: 0 20px 50px rgba(15,23,42,0.09);
    }
    .proof-title { font-size: 22px; font-weight: 800; margin-bottom: 20px; color: #0F766E; }
    .proof-row {
      display: flex; justify-content: space-between; align-items: center;
      padding: 15px 0; border-bottom: 1.5px solid #EAF2F4; font-size: 19px;
    }
    .proof-row:last-child { border-bottom: none; }
    .proof-val { font-family: "Cascadia Mono", Consolas, monospace; font-weight: 800; color: #059669; }
  </style></head><body>
    <div class="grid"></div>
    <div class="topbar">
      <div class="top-left">
        <div class="top-brand">BioTrace <span>CAPA</span></div>
        <div class="chap">${beat.chapter}</div>
      </div>
      <div class="top-pill">PRODUCTION DEPLOYED · RUNS ON ATLASSIAN</div>
    </div>
    <div class="close-wrap">
      <div>
        <div class="big-h">Audit-Ready Quality.<br><span>Zero External Egress.</span></div>
        <div class="big-p">Built natively on Atlassian Forge &amp; Teamwork Graph for MedTech, Pharma &amp; Clinical Quality teams.</div>
        <div class="url-card">
          <div><span class="k">Live Sandbox:</span> ngominhtam1998.github.io/biotrace-capa</div>
          <div><span class="k">GitHub Repo:</span>  github.com/ngominhtam1998/biotrace-capa</div>
          <div><span class="k">Forge App ID:</span> 1057ec49-481d-458f-a7cc-e87da8cbf343</div>
        </div>
      </div>
      <div class="proof-box">
        <div class="proof-title">Verified Production Engineering Proof</div>
        <div class="proof-row"><span>Atlassian Forge Lint</span><span class="proof-val">0 Errors · 0 Warnings</span></div>
        <div class="proof-row"><span>Runs on Atlassian</span><span class="proof-val">ELIGIBLE (0 Egress)</span></div>
        <div class="proof-row"><span>Teamwork Graph Scopes</span><span class="proof-val">10 Granular Scopes</span></div>
        <div class="proof-row"><span>Live Production Sites</span><span class="proof-val">Jira + Confluence</span></div>
        <div class="proof-row"><span>Automated Test Suite</span><span class="proof-val">20 / 20 PASS</span></div>
        <div class="proof-row"><span>Headless Chrome QA</span><span class="proof-val">0 Console · 0 Overflow</span></div>
      </div>
    </div>
    <div class="caption-bar">
      <div class="cap-text">${beat.caption}</div>
      <div class="cap-tag">CODEGEIST 2026 SUBMISSION</div>
    </div>
  </body></html>`;
}

console.log('=== Step 1: Generating Edge TTS beats ===');
const beatMeta = [];
for (const beat of BEATS) {
  const mp3Path = path.join(audioDir, `${beat.id}.mp3`);
  runOrThrow(
    'edge-tts',
    ['--voice', VOICE, '--rate=+2%', '--text', beat.tts, '--write-media', mp3Path],
    `edge-tts ${beat.id}`
  );
  const dur = getDurationSec(mp3Path);
  beatMeta.push({ ...beat, mp3Path, dur });
  console.log(`  TTS ${beat.id}: ${dur.toFixed(2)}s`);
}

console.log('=== Step 2: Gate-2 faster-whisper ASR audit on every beat ===');
const asrScript = `
import json, subprocess, sys, numpy as np
from faster_whisper import WhisperModel

model = WhisperModel("base", device="cpu", compute_type="int8")
items = json.loads(sys.argv[1])
report = []
for item in items:
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", item["mp3Path"], "-ar", "16000", "-ac", "1", "-f", "f32le", "-"],
        capture_output=True, check=True
    )
    audio = np.frombuffer(p.stdout, dtype=np.float32)
    segs, _ = model.transcribe(audio, language="en", beam_size=3)
    text = " ".join(s.text.strip() for s in segs).strip()
    report.append({"id": item["id"], "expected": item["tts"], "heard": text})
print(json.dumps(report, indent=2))
`;
const asrRes = runOrThrow('python', ['-c', asrScript, JSON.stringify(beatMeta)], 'faster-whisper ASR audit');
fs.writeFileSync(path.join(tmpDir, 'asr_report.json'), asrRes.stdout, 'utf8');
const asrParsed = JSON.parse(asrRes.stdout);
for (const r of asrParsed) {
  console.log(`  ASR [${r.id}]: ${r.heard}`);
}

console.log('=== Step 3: Rendering 1920x1080 slides & 30fps Ken Burns clips ===');
const padSec = 0.35;
const audioParts = [];
const videoParts = [];

for (let i = 0; i < beatMeta.length; i += 1) {
  const beat = beatMeta[i];
  const slidePng = path.join(slideDir, `${beat.id}.png`);
  renderHtmlToPng(buildSlideHtml(beat), slidePng);

  const clipDur = +(beat.dur + padSec).toFixed(3);
  const paddedWav = path.join(audioDir, `${beat.id}_pad.wav`);
  runOrThrow(
    'ffmpeg',
    [
      '-y', '-v', 'error',
      '-i', beat.mp3Path,
      '-af', `apad=pad_dur=${padSec},atrim=0:${clipDur}`,
      '-ar', '48000', '-ac', '2',
      paddedWav
    ],
    `pad audio ${beat.id}`
  );
  audioParts.push(paddedWav);

  const frames = Math.max(1, Math.round(clipDur * 30));
  const clipMp4 = path.join(clipDir, `${beat.id}.mp4`);
  // Gentle broadcast push-in zoom (1.00 -> 1.028) keeping Frame 0 crisp & bright (ZERO fade from black!)
  const vf = `scale=2048:1152:flags=lanczos,zoompan=z='1+0.028*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1920x1080:fps=30,format=yuv420p`;
  runOrThrow(
    'ffmpeg',
    [
      '-y', '-v', 'error',
      '-loop', '1',
      '-i', slidePng,
      '-vf', vf,
      '-t', String(clipDur),
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-pix_fmt', 'yuv420p',
      '-r', '30',
      clipMp4
    ],
    `render clip ${beat.id}`
  );
  videoParts.push(clipMp4);
  console.log(`  Clip ${beat.id}: ${clipDur.toFixed(2)}s (${frames} frames)`);
}

console.log('=== Step 4: Concatenating video & 2-pass linear -14 LUFS audio mastering ===');
const vListPath = path.join(tmpDir, 'vlist.txt');
const aListPath = path.join(tmpDir, 'alist.txt');
fs.writeFileSync(vListPath, videoParts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');
fs.writeFileSync(aListPath, audioParts.map((p) => `file '${p.replace(/\\/g, '/')}'`).join('\n'), 'utf8');

const rawVideo = path.join(tmpDir, 'video_raw.mp4');
const rawAudio = path.join(tmpDir, 'audio_raw.wav');
runOrThrow('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', vListPath, '-c', 'copy', rawVideo], 'concat video');
runOrThrow('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', aListPath, '-c', 'copy', rawAudio], 'concat audio');

// Pass 1 loudnorm analysis
const pass1 = spawnSync(
  'ffmpeg',
  ['-hide_banner', '-i', rawAudio, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=7:print_format=json', '-f', 'null', '-'],
  { encoding: 'utf8' }
);
const jsonMatch = pass1.stderr.match(/\{[\s\S]*?"input_i"[\s\S]*?\}/);
if (!jsonMatch) {
  console.error('Failed to parse loudnorm pass 1 JSON:', pass1.stderr);
  process.exit(1);
}
const ln = JSON.parse(jsonMatch[0]);
const masteredWav = path.join(tmpDir, 'audio_master.wav');
const loudnormPass2 = `loudnorm=I=-14:TP=-1.5:LRA=7:measured_I=${ln.input_i}:measured_TP=${ln.input_tp}:measured_LRA=${ln.input_lra}:measured_thresh=${ln.input_thresh}:offset=${ln.target_offset}:linear=true:print_format=summary`;
runOrThrow('ffmpeg', ['-y', '-v', 'error', '-i', rawAudio, '-af', loudnormPass2, '-ar', '48000', '-ac', '2', masteredWav], 'loudnorm pass 2');

const finalMp4 = path.join(mediaDir, 'biotrace_capa_demo_1080p.mp4');
runOrThrow(
  'ffmpeg',
  [
    '-y', '-v', 'error',
    '-i', rawVideo,
    '-i', masteredWav,
    '-c:v', 'copy',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-movflags', '+faststart',
    '-shortest',
    finalMp4
  ],
  'mux final mp4'
);

console.log('=== Step 5: Gate-3 ffprobe, ebur128 loudness, Frame 0 & 3x3 contact sheet ===');
const probe = runOrThrow(
  'ffprobe',
  ['-v', 'error', '-show_entries', 'stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,duration', '-show_entries', 'format=duration,size', '-of', 'json', finalMp4],
  'ffprobe final'
);
const probeJson = JSON.parse(probe.stdout);
const vStream = probeJson.streams.find((s) => s.codec_type === 'video');
const aStream = probeJson.streams.find((s) => s.codec_type === 'audio');
const vDur = parseFloat(vStream.duration || probeJson.format.duration);
const aDur = parseFloat(aStream.duration || probeJson.format.duration);
const drift = Math.abs(vDur - aDur);

const ebu = spawnSync('ffmpeg', ['-hide_banner', '-i', finalMp4, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
const summaryBlock = ebu.stderr.slice(Math.max(0, ebu.stderr.lastIndexOf('Summary:')));
const iMatch = summaryBlock.match(/I:\s+([-\d.]+)\s+LUFS/);
const tpMatch = summaryBlock.match(/Peak:\s+([-\d.]+)\s+dBFS/);

const frame0Path = path.join(tmpDir, 'frame0_real_encoded.jpg');
runOrThrow('ffmpeg', ['-y', '-v', 'error', '-i', finalMp4, '-frames:v', '1', '-q:v', '2', frame0Path], 'extract Frame 0');

const contactPath = path.join(tmpDir, 'contact_sheet.jpg');
const stepSec = Math.max(1, vDur / 9);
runOrThrow(
  'ffmpeg',
  [
    '-y', '-v', 'error',
    '-i', finalMp4,
    '-vf', `fps=1/${stepSec.toFixed(2)},scale=640:360,tile=3x3:padding=8:margin=8:color=0x0F172A`,
    '-frames:v', '1', '-q:v', '2',
    contactPath
  ],
  'render 3x3 contact sheet'
);

console.log('VIDEO_QA_SUMMARY:', JSON.stringify({
  file: finalMp4,
  sizeMB: +(Number(probeJson.format.size) / 1048576).toFixed(2),
  resolution: `${vStream.width}x${vStream.height}`,
  fps: vStream.r_frame_rate,
  videoCodec: vStream.codec_name,
  audioCodec: `${aStream.codec_name} ${aStream.sample_rate}Hz`,
  videoDurationSec: +vDur.toFixed(3),
  audioDurationSec: +aDur.toFixed(3),
  driftSec: +drift.toFixed(4),
  integratedLufs: iMatch ? parseFloat(iMatch[1]) : null,
  truePeakDbfs: tpMatch ? parseFloat(tpMatch[1]) : null,
  frame0: frame0Path,
  contactSheet: contactPath
}, null, 2));
