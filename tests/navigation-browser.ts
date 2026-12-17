import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { launchBrowser, waitFor } from "./support/image-browser.ts";
import { origin } from "./support/local-project.ts";

test("public navigation shows prefetched content within 100 ms", async (t) => {
  const browser = await launchBrowser();
  const { send, evaluate, click } = browser;
  const slow: string[] = [];
  try {
    await send("Emulation.setDeviceMetricsOverride", {
      width: 1536, height: 864, deviceScaleFactor: 1, mobile: false,
    });
    await send("Network.emulateNetworkConditions", {
      offline: false, latency: 120, downloadThroughput: -1, uploadThroughput: -1,
    });
    await send("Page.navigate", { url: origin.href });
    await waitFor(async () => await evaluate('!!document.querySelector("#overview-tasks")') === true, "Overview");

    async function measure(name: string, link: string, content: string) {
      // Allow speculative requests to finish. The measured interval starts at click.
      await delay(1200);
      await evaluate(`function(selector) {
        window.navigationTime = null;
        document.addEventListener("click", event => {
          function frame() {
            const element = document.querySelector(selector);
            if (element && element.getClientRects().length) {
              window.navigationTime = performance.now() - event.timeStamp;
            } else if (performance.now() - event.timeStamp < 5000) {
              requestAnimationFrame(frame);
            }
          }
          requestAnimationFrame(frame);
        }, { capture: true, once: true });
      }`, [content]);
      await click(link);
      await waitFor(async () => await evaluate('typeof window.navigationTime === "number"') === true, name);
      const ms = z.number().parse(await evaluate("window.navigationTime"));
      t.diagnostic(name + " " + ms.toFixed(1) + " ms");
      if (ms >= 100) slow.push(name);
    }

    const boardRequests = async () => z.array(z.string()).parse(await evaluate(`Array.from(new Set(
      performance.getEntriesByType("resource")
        .filter(entry => entry.initiatorType === "fetch")
        .map(entry => new URL(entry.name).pathname)
        .filter(path => path.startsWith("/projects/"))
    ))`));

    for (let round = 0; round < 3; round++) {
      await measure("Catalog", 'nav a[href="/projects"]', "main article a");
      if (round === 0) {
        await delay(800);
        assert.deepEqual(await boardRequests(), [], "Visible cards alone should not fetch boards");
      }
      const board = z.string().parse(await evaluate('document.querySelector("main article a").pathname'));
      await evaluate('document.querySelector("main article a").focus()');
      if (round === 0) {
        await waitFor(async () => (await boardRequests()).includes(board), "Board prefetch on focus");
      }
      await measure("Board", "main article a", "[data-task-scroll]");
      assert.deepEqual(await boardRequests(), [board]);
      await measure("Overview", 'nav a[href="/"]', "main #overview-tasks");
      assert.equal(await evaluate('document.querySelectorAll("main dd").length'), 7);
    }
    assert.equal(await evaluate(`performance.getEntriesByType("resource").some(entry =>
      /^\\/(task-comments|task-archive)\\//.test(new URL(entry.name).pathname))`), false);
    assert.deepEqual(slow, []);
  } finally {
    await browser.close();
  }
});
