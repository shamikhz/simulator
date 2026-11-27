import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 3210;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const ALL_PAGES = [
  "/",
  "/explore",
  "/career",
  "/money",
  "/business",
  "/compare",
  "/saved",
  "/about",
  "/how-it-works",
  "/privacy",
  "/terms",
  "/career/job-vs-freelancing",
  "/career/job-switch-comparison",
  "/career/career-break-simulator",
  "/career/skill-learning-investment",
  "/career/salary-growth-scenario",
  "/career/full-time-vs-part-time",
  "/money/save-vs-spend",
  "/money/debt-repayment-strategy",
  "/money/emergency-fund-planner",
  "/money/rent-vs-buy",
  "/money/monthly-budget-scenario",
  "/money/early-loan-repayment",
  "/business/start-business-vs-employed",
  "/business/product-pricing-simulator",
  "/business/business-break-even-simulator",
  "/business/hiring-vs-outsourcing",
  "/business/marketing-budget-simulator",
  "/business/side-hustle-growth-simulator",
];

const VIEWPORTS = [
  [320, 640],
  [360, 740],
  [390, 844],
  [430, 932],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1440, 900],
  [1920, 1080],
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await sleep(300);
  }
  throw new Error(`Server did not respond on ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.pageErrors = [];
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
    this.ws.addEventListener("message", (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === "Runtime.consoleAPICalled" && msg.params?.type === "error") {
        const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? "").join(" ");
        this.consoleErrors.push(text);
      } else if (msg.method === "Runtime.exceptionThrown") {
        const desc = msg.params?.exceptionDetails?.exception?.description || msg.params?.exceptionDetails?.text || "Uncaught exception";
        this.pageErrors.push(desc);
      }
    });
    await this.send("Page.enable");
    await this.send("Runtime.enable");
    await this.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async navigate(url) {
    await this.send("Page.navigate", { url });
    const start = Date.now();
    while (Date.now() - start < 10000) {
      const ready = await this.eval(
        `Boolean(document && document.documentElement && document.readyState === 'complete' && document.body && document.querySelector('h1'))`
      ).catch(() => false);
      if (ready) break;
      await sleep(150);
    }
    await sleep(450);
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result?.value;
  }

  close() {
    this.ws.close();
  }
}

async function launchBrowser(executablePath, debugPort) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "whatiflab-cdp-"));
  const proc = spawn(
    executablePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let wsUrl = null;
  const start = Date.now();
  while (Date.now() - start < 15000) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const targets = await res.json();
      const pageTarget = targets.find((t) => t.type === "page");
      if (pageTarget?.webSocketDebuggerUrl) {
        wsUrl = pageTarget.webSocketDebuggerUrl;
        break;
      }
    } catch {}
    await sleep(250);
  }
  if (!wsUrl) {
    proc.kill("SIGKILL");
    throw new Error(`Browser failed to expose CDP on port ${debugPort}`);
  }
  const client = new CDPClient(wsUrl);
  await client.connect();
  return {
    client,
    cleanup: () => {
      try { client.close(); } catch {}
      try { proc.kill("SIGKILL"); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

async function runBrowserSuite(browserName, executablePath, debugPort) {
  console.log(`\n=== Running Live Browser Audit in ${browserName} ===`);
  const { client, cleanup } = await launchBrowser(executablePath, debugPort);
  try {
    // 1. Check all 29 app pages for console errors, page errors, semantic h1, and chart presence on simulator pages
    for (const route of ALL_PAGES) {
      await client.navigate(`${BASE_URL}${route}`);
      const isSimPage = route.split("/").length === 3 && !route.startsWith("/how-it-works");
      if (isSimPage) {
        const chartWaitStart = Date.now();
        while (Date.now() - chartWaitStart < 5000) {
          const ready = await client.eval(`(() => {
            const svgs = Array.from(document.querySelectorAll('svg.recharts-surface'));
            return svgs.some(svg => {
              const r = svg.getBoundingClientRect();
              return r.width > 100 && r.height > 100;
            });
          })()`);
          if (ready) break;
          await sleep(150);
        }
      }
      const audit = await client.eval(`(() => {
        const h1s = document.querySelectorAll('h1').length;
        const hasMain = Boolean(document.querySelector('main#main-content'));
        const lang = document.documentElement.getAttribute('lang');
        const chartRects = Array.from(document.querySelectorAll('svg.recharts-surface')).map(s => s.getBoundingClientRect());
        const maxChart = chartRects.reduce((best, r) => (r.width * r.height > best.width * best.height ? r : best), { width: 0, height: 0 });
        const unlabeledInputs = Array.from(document.querySelectorAll('input, select')).filter(el => {
          if (el.type === 'hidden') return false;
          const id = el.id;
          const hasFor = id && document.querySelector('label[for="' + id + '"]');
          const hasAria = el.getAttribute('aria-label') || el.getAttribute('aria-labelledby');
          return !hasFor && !hasAria;
        }).length;
        return {
          title: document.title,
          h1s,
          hasMain,
          lang,
          hasChartSvg: chartRects.length > 0,
          chartWidth: maxChart.width,
          chartHeight: maxChart.height,
          unlabeledInputs,
          overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      })()`);

      assert.equal(audit.lang, "en", `${route}: missing lang=en`);
      assert.equal(audit.hasMain, true, `${route}: missing main#main-content`);
      assert.equal(audit.h1s, 1, `${route}: expected 1 h1, got ${audit.h1s}`);
      assert.equal(audit.unlabeledInputs, 0, `${route}: found ${audit.unlabeledInputs} unlabeled controls`);
      assert.equal(audit.overflow, false, `${route}: horizontal overflow at 1280px`);

      if (isSimPage) {
        assert.ok(audit.chartWidth > 100 && audit.chartHeight > 100, `${route}: Recharts SVG did not render (hasSvg=${audit.hasChartSvg}, ${audit.chartWidth}x${audit.chartHeight})`);
      }
    }
    console.log(`PASS: All ${ALL_PAGES.length} routes rendered cleanly with 1 <h1>, 0 unlabeled inputs, and Recharts SVGs.`);

    // 2. Responsive check across all 9 viewports on key screens
    const responsiveRoutes = ["/", "/explore", "/career/job-vs-freelancing", "/compare", "/saved"];
    for (const [w, h] of VIEWPORTS) {
      await client.send("Emulation.setDeviceMetricsOverride", {
        width: w,
        height: h,
        deviceScaleFactor: 1,
        mobile: w < 768,
      });
      for (const route of responsiveRoutes) {
        await client.navigate(`${BASE_URL}${route}`);
        const ov = await client.eval(`({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          overflow: document.documentElement.scrollWidth > window.innerWidth
        })`);
        assert.equal(ov.overflow, false, `${browserName} overflow at ${w}x${h} on ${route}: scrollWidth=${ov.scrollWidth}, innerWidth=${ov.innerWidth}`);
      }
    }
    console.log(`PASS: Responsive overflow check passed at all 9 widths (320px–1920px).`);

    // Restore desktop viewport for E2E journey
    await client.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // 3. Full 10-step E2E Journey
    await client.navigate(`${BASE_URL}/`);
    const heroOk = await client.eval(`document.querySelector('h1')?.textContent?.includes('Before You Decide, See What Could Happen.')`);
    assert.equal(heroOk, true, "Homepage hero headline missing");

    // Navigate to /career -> Job vs Freelancing
    await client.navigate(`${BASE_URL}/career`);
    await client.eval(`document.querySelector('a[href="/career/job-vs-freelancing"]')?.click()`);
    await sleep(1000);

    const initialOutcome = await client.eval(`document.querySelector('section[aria-labelledby="results-panel-heading"] p.text-3xl')?.textContent`);

    // Change hourlyRate input via native setter + React input event
    await client.eval(`(() => {
      const inputs = Array.from(document.querySelectorAll('input[type="number"]'));
      // hourlyRate is 5th numeric input (index 4) in job-vs-freelancing
      const target = inputs.find(el => el.value === '1600');
      if (!target) throw new Error('Could not find hourlyRate input=1600');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(target, '2800');
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await sleep(300);
    const updatedOutcome = await client.eval(`document.querySelector('section[aria-labelledby="results-panel-heading"] p.text-3xl')?.textContent`);
    assert.notEqual(updatedOutcome, initialOutcome, "Primary outcome did not recalculate live after input change");

    // Click Save Scenario -> type name -> Confirm Save
    await client.eval(`(() => {
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Save Scenario'));
      saveBtn?.click();
    })()`);
    await sleep(200);
    await client.eval(`(() => {
      const nameInput = document.getElementById('scenario-name-input');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(nameInput, 'E2E Audit Freelance Plan');
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(100);
    await client.eval(`(() => {
      const confirmBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Confirm Save'));
      confirmBtn?.click();
    })()`);
    await sleep(300);

    // Reload browser & verify saved scenario persists on /saved
    await client.navigate(`${BASE_URL}/saved`);
    await client.send("Page.reload");
    await sleep(1000);
    const savedFound = await client.eval(`document.body.innerText.includes('E2E Audit Freelance Plan')`);
    assert.equal(savedFound, true, "Saved scenario did not persist across reload");

    // Reopen saved scenario
    await client.eval(`(() => {
      const reopenLink = Array.from(document.querySelectorAll('a')).find(a => a.textContent.includes('Reopen'));
      reopenLink?.click();
    })()`);
    await sleep(1200);
    const reopenedOk = await client.eval(`document.body.innerText.includes('Loaded: E2E Audit Freelance Plan') && Boolean(Array.from(document.querySelectorAll('input[type="number"]')).find(el => el.value === '2800'))`);
    assert.equal(reopenedOk, true, "Reopened scenario did not restore saved name and modified hourlyRate=2800");

    // Check Service Worker registration
    const swRegistered = await client.eval(`(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.getRegistration();
      return Boolean(reg && reg.active);
    })()`);
    assert.equal(swRegistered, true, "Service worker was not active");

    // Measure Navigation Timing & Paint metrics on /career/job-vs-freelancing
    const perfMetrics = await client.eval(`(() => {
      const n = performance.getEntriesByType('navigation')[0];
      const paints = performance.getEntriesByType('paint');
      const fcp = paints.find(p => p.name === 'first-contentful-paint');
      return {
        domContentLoadedMs: n ? Math.round(n.domContentLoadedEventEnd) : null,
        loadMs: n ? Math.round(n.loadEventEnd) : null,
        fcpMs: fcp ? Math.round(fcp.startTime) : null,
      };
    })()`);

    // Offline PWA navigation test on cached routes
    await client.send("Network.enable");
    await client.send("Network.emulateNetworkConditions", {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await client.navigate(`${BASE_URL}/`);
    const offlineHomeH1 = await client.eval(`document.querySelector('h1')?.textContent || ''`);
    assert.ok(offlineHomeH1.includes("Before You Decide"), `${browserName} offline home fallback failed`);

    await client.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });

    // Verify Compare page renders presets + saved scenario
    await client.navigate(`${BASE_URL}/compare?sim=job-vs-freelancing`);
    const compareOk = await client.eval(`document.body.innerText.includes('E2E Audit Freelance Plan') && document.body.innerText.includes('Conservative Preset')`);
    assert.equal(compareOk, true, "Compare page did not include presets and saved scenario");

    assert.equal(client.consoleErrors.length, 0, `${browserName} console errors: ${client.consoleErrors.join(" | ")}`);
    assert.equal(client.pageErrors.length, 0, `${browserName} uncaught exceptions: ${client.pageErrors.join(" | ")}`);
    console.log(`PASS: Full 10-step E2E journey, LocalStorage persistence, SW offline fallback, perf (${JSON.stringify(perfMetrics)}), and 0 console/page errors verified in ${browserName}.`);
  } finally {
    cleanup();
  }
}

async function main() {
  const server = spawn("node", ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: "ignore",
  });
  try {
    await waitForServer(BASE_URL);
    if (fs.existsSync(CHROME_PATH)) {
      await runBrowserSuite("Google Chrome", CHROME_PATH, 9222);
    }
    if (fs.existsSync(EDGE_PATH)) {
      await runBrowserSuite("Microsoft Edge", EDGE_PATH, 9223);
    }
  } finally {
    try { server.kill("SIGKILL"); } catch {}
  }
}

main().catch((err) => {
  console.error("E2E AUDIT FAILED:", err);
  process.exit(1);
});
