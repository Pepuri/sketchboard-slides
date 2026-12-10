import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [, , revisionPath, playwrightPath, edgePath, editorUrl] = process.argv;
const require = createRequire(import.meta.url);
const { chromium } = require(playwrightPath);
const revision = path.resolve(revisionPath);
const evidence = path.join(revision, 'validation');
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: edgePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const findings = [];
try {
  await page.clock.install();
  await page.goto(pathToFileURL(path.join(revision, 'review.html')).href);
  assert.equal(await page.locator('nav button').count(), 5);
  for (let n = 0; n < 5; n++) {
    await page.locator('nav button').nth(n).click();
    const overlaps = await page.locator('#stage svg').evaluate(svg => {
      const text = [...svg.querySelectorAll('text')].map(node => ({ value: node.textContent, box: node.getBBox() }));
      const overlaps = [];
      text.forEach(({ value, box: a }, i) => {
        if (a.x < 0 || a.x + a.width > 1280 || a.y < 0 || a.y + a.height > 720) overlaps.push(value);
        text.slice(i + 1).forEach(({ value: other, box: b }) => {
          if (Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 2 &&
              Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 2) {
            overlaps.push([value, other]);
          }
        });
      });
      return overlaps;
    });
    assert.deepEqual(overlaps, [], `Slide ${n + 1} has clipping or text overlap`);
    await page.locator('#stage').screenshot({ path: path.join(evidence, `slide-${n + 1}.png`) });
    await page.getByRole('button', { name: '처음부터 재생' }).click();
    await page.clock.runFor(160);
    const progress = Number(await page.locator('#time').inputValue());
    assert.ok(progress > 1 && progress < 195);
    assert.ok(await page.locator('#stage g[style*="opacity: 0;"]').count());
    await page.locator('#time').evaluate(input => {
      input.value = 150;
      input.dispatchEvent(new Event('input'));
    });
    const camera = (await page.locator('#stage svg').getAttribute('viewBox')).split(' ').map(Number);
    if (n === 2 || n === 3) {
      assert.ok(camera[0] > 0 && camera[2] < 1280);
      const clipped = await page.locator('#stage svg text').evaluateAll((nodes, [x, y, w, h]) =>
        nodes.filter(node => {
          const b = node.getBBox();
          return b.x < x || b.x + b.width > x + w || b.y < y || b.y + b.height > y + h;
        }).map(node => node.textContent), camera);
      assert.deepEqual(clipped, [], `Slide ${n + 1} camera clips text`);
    }
    await page.getByRole('button', { name: '완성 화면' }).click();
    assert.equal(await page.locator('#stage svg').getAttribute('viewBox'), '0 0 1280 720');
    findings.push({ slide: n + 1, render: 'pass', playbackAndScrub: 'pass', camera });
  }
  assert.ok((await page.locator('#hint').innerText()).includes(`${path.basename(revision)} 승인`));
  assert.deepEqual(errors, []);
  await writeFile(path.join(evidence, 'edge-review.json'), JSON.stringify(findings, null, 2));
  console.log(`Edge verified ${findings.length} slides`);
  if (editorUrl) {
    const imports = [];
    for (const [folder, name, accept] of [
      ['scenes', '03.excalidraw', '.excalidraw'],
      ['animation', '03.excanim', '.excanim'],
    ]) {
      const editor = await browser.newPage();
      await editor.route('**/*', route => {
        const url = new URL(route.request().url());
        return url.origin === new URL(editorUrl).origin ? route.continue() : route.abort();
      });
      await editor.goto(editorUrl);
      const input = editor.locator(`input[type=file][accept^="${accept}"]`);
      await input.setInputFiles(path.join(revision, folder, name));
      await editor.locator('.excalidraw canvas').first().waitFor();
      await editor.screenshot({ path: path.join(evidence, `editor-${folder}.png`) });
      const welcome = editor.getByRole('button', { name: 'Open Excalimate', exact: true });
      try {
        await welcome.waitFor({ state: 'hidden', timeout: 5000 });
      } catch (error) {
        console.error(`${name}: ${await editor.locator('body').innerText()}`);
        throw error;
      }
      imports.push({ file: name, opened: true });
      await editor.close();
    }
    await writeFile(path.join(evidence, 'editor-import.json'), JSON.stringify(imports, null, 2));
    console.log('Local Excalimate opened both source formats');
  }
} finally {
  await browser.close();
}
