/**
 * BioTrace CAPA — Headless Chrome CDP Automated QA & 1280x720 Live Screenshot Suite
 * Uses native Node 24 WebSocket + HTTP server + Chrome --headless=new (0 external deps, < 180MB RAM).
 * Verifies: 0 console errors, 0 page errors, 0 failed network requests, 0px horizontal overflow at 1440x900 & 1280x720.
 */

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const docsDir = path.join(root, 'docs');
const mediaDir = path.join(root, 'media');
fs.mkdirSync(mediaDir, { recursive: true });

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png'
};

function startStaticServer(dir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      const fullPath = path.join(dir, rel);
      if (!fullPath.startsWith(dir) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(fullPath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}/` });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForCdp(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = await res.json();
        const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('Timed out waiting for headless Chrome CDP');
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
  }

  async connect() {
    this.ws = new WebSocket(this.wsUrl);
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(evt.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method && this.listeners.has(msg.method)) {
        for (const fn of this.listeners.get(msg.method)) fn(msg.params);
      }
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    });
    if (res.exceptionDetails) {
      throw new Error(`JS Eval error: ${res.exceptionDetails.text}`);
    }
    return res.result?.value;
  }

  async screenshot(outPath, width = 1280, height = 720) {
    await this.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(220);
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }

  close() {
    try {
      this.ws?.close();
    } catch {}
  }
}

const { server, url } = await startStaticServer(docsDir);
const cdpPort = 19220 + Math.floor(Math.random() * 500);
const tmpProfile = path.join(root, '.tmp-chrome-qa');
fs.rmSync(tmpProfile, { recursive: true, force: true });

const chrome = spawn(
  CHROME_PATH,
  [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${tmpProfile}`,
    '--no-sandbox',
    '--disable-gpu',
    '--disable-extensions',
    '--hide-scrollbars',
    '--window-size=1440,900',
    'about:blank'
  ],
  { stdio: 'ignore' }
);

const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];

try {
  const wsUrl = await waitForCdp(cdpPort);
  const cdp = new CdpClient(wsUrl);
  await cdp.connect();

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Log.enable');

  cdp.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') {
      consoleErrors.push(p.args.map((a) => a.value || a.description).join(' '));
    }
  });
  cdp.on('Runtime.exceptionThrown', (p) => {
    pageErrors.push(p.exceptionDetails?.text || 'Uncaught exception');
  });
  cdp.on('Log.entryAdded', (p) => {
    if (p.entry?.level === 'error') {
      consoleErrors.push(p.entry.text);
    }
  });
  cdp.on('Network.loadingFailed', (p) => {
    if (!p.canceled) failedRequests.push(`${p.errorText} (${p.type})`);
  });
  cdp.on('Network.responseReceived', (p) => {
    if (p.response.status >= 400) {
      failedRequests.push(`HTTP ${p.response.status} ${p.response.url}`);
    }
  });

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  });
  await cdp.send('Page.navigate', { url });
  await sleep(900);

  const tabs = ['tab-graph', 'tab-gate', 'tab-part11', 'tab-twg', 'tab-dossier'];
  const viewports = [
    { width: 1440, height: 900 },
    { width: 1280, height: 720 }
  ];

  const overflowReport = [];
  for (const vp of viewports) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(160);
    for (const tabId of tabs) {
      await cdp.evalJs(`document.getElementById('${tabId}').click(); window.scrollTo(0, 0);`);
      await sleep(120);
      const ov = await cdp.evalJs(`Math.max(0, document.documentElement.scrollWidth - window.innerWidth)`);
      overflowReport.push({ viewport: `${vp.width}x${vp.height}`, tab: tabId, overflowPx: ov });
    }
  }

  // Capture 5 crisp 1280x720 live screenshots
  // 1. Teamwork Graph Blast-Radius Map (CAPA-402 + click Stale SOP node)
  await cdp.evalJs(`
    document.querySelector('[data-scenario="capa-402"]').click();
    document.getElementById('tab-graph').click();
    const sopNode = [...document.querySelectorAll('.graph-node')].find(g => g.dataset.nodeId.includes('884102'));
    if (sopNode) sopNode.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    window.scrollTo(0, 0);
  `);
  await cdp.screenshot(path.join(mediaDir, '01_teamwork_graph_blast_radius.png'), 1280, 720);

  // 2. CAPA & ISO 13485 Clause Gate (CAPA-402)
  await cdp.evalJs(`
    document.getElementById('tab-gate').click();
    window.scrollTo(0, 0);
  `);
  await cdp.screenshot(path.join(mediaDir, '02_capa_iso13485_clause_gate.png'), 1280, 720);

  // 3. 21 CFR Part 11 Ledger + LIVE 1-Byte Tamper Simulation on CAPA-355
  await cdp.evalJs(`
    document.querySelector('[data-scenario="capa-355"]').click();
    document.getElementById('tab-part11').click();
    document.getElementById('toggle-tamper-btn').click();
    document.getElementById('toast').classList.remove('visible');
    window.scrollTo(0, 0);
  `);
  await sleep(150);
  const tamperStatus = await cdp.evalJs(`document.getElementById('part11-status-pill').textContent.trim()`);
  await cdp.screenshot(path.join(mediaDir, '03_part11_tamper_detected.png'), 1280, 720);
  // Restore baseline & verify clean restoration
  await cdp.evalJs(`document.getElementById('toggle-tamper-btn').click();`);
  await sleep(100);
  const restoredStatus = await cdp.evalJs(`document.getElementById('part11-status-pill').textContent.trim()`);

  // 4. Teamwork Graph GraphQL Explorer (CAPA-402 + cypherQueryV2 blast-radius execution)
  await cdp.evalJs(`
    document.querySelector('[data-scenario="capa-402"]').click();
    document.getElementById('tab-twg').click();
    document.querySelector('[data-qid="cypher-blast-radius"]').click();
    document.getElementById('run-twg-btn').click();
    document.getElementById('toast').classList.remove('visible');
    window.scrollTo(0, 0);
  `);
  await cdp.screenshot(path.join(mediaDir, '04_teamwork_graph_graphql.png'), 1280, 720);

  // 5. FDA Inspection Dossier & Jira ADF Export (CAPA-355 Grade A)
  await cdp.evalJs(`
    document.querySelector('[data-scenario="capa-355"]').click();
    document.getElementById('tab-dossier').click();
    document.getElementById('dossier-mode-md').click();
    document.getElementById('toast').classList.remove('visible');
    window.scrollTo(0, 0);
  `);
  await cdp.screenshot(path.join(mediaDir, '05_fda_dossier_adf_export.png'), 1280, 720);

  cdp.close();

  const maxOverflow = Math.max(...overflowReport.map((r) => r.overflowPx));
  console.log('QA_SUMMARY:', JSON.stringify({
    consoleErrors: consoleErrors.length,
    pageErrors: pageErrors.length,
    failedRequests: failedRequests.length,
    maxOverflowPx: maxOverflow,
    tamperStatus,
    restoredStatus,
    screenshots: 5
  }, null, 2));

  if (consoleErrors.length || pageErrors.length || failedRequests.length || maxOverflow > 0 || tamperStatus !== 'TAMPER_DETECTED' || restoredStatus !== 'VERIFIED_CHAIN') {
    console.error('QA FAILED:', { consoleErrors, pageErrors, failedRequests, overflowReport, tamperStatus, restoredStatus });
    process.exitCode = 1;
  }
} finally {
  chrome.kill('SIGKILL');
  server.close();
  await sleep(300);
  fs.rmSync(tmpProfile, { recursive: true, force: true });
}
