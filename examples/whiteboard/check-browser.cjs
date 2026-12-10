const assert = require('node:assert/strict');
const { writeFile } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function main() {
  const [, , revision, playwrightPath, edgePath] = process.argv;
  const { chromium } = require(playwrightPath);
  const browser = await chromium.launch({ executablePath: edgePath, headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1150, height: 900 } });
    const issues = [];
    page.on('pageerror', error => issues.push(error.message));
    await page.goto(pathToFileURL(path.join(revision, 'review.html')).href);
    assert.equal(await page.locator('nav button').count(), 3);
    await page.getByRole('button', { name: '재생', exact: true }).click();
    await page.waitForFunction(() => Number(document.querySelector('#seek').value) > 25,
      undefined, { polling: 100 });
    await page.getByRole('button', { name: '일시 정지' }).click();

    const duration = Number(await page.locator('#seek').getAttribute('max'))/30;
    const checkpoints = duration === 60 ? [2.7, 20.8, 36.5, 41.7, 53.5, 60] : [1.7, 7.6, 17.9, 22.6, 27.1, 32];
    const evidence = [];
    for (const second of checkpoints) {
      await page.locator('#seek').evaluate((input, t) => {
        input.value = Math.round(t * 30);
        input.dispatchEvent(new Event('input'));
      }, second);
      const state = await page.locator('svg').evaluate(svg => {
        const visible = node => node.style.visibility === 'visible';
        const [x, y, w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
        const texts = [...svg.querySelectorAll('text')].filter(node => {
          const r = node.getBBox();
          const transforms = node.transform.baseVal;
          const { e, f } = transforms.numberOfItems ? transforms.getItem(0).matrix : { e: 0, f: 0 };
          return visible(node) && r.x + e >= x && r.y + f >= y &&
            r.x + e + r.width <= x + w && r.y + f + r.height <= y + h;
        }).map(node => node.textContent);
        return {
          camera: [x, y, w, h],
          visiblePaths: [...svg.querySelectorAll('path')].filter(visible).length,
          pen: svg.querySelector('circle').style.visibility, texts,
          brushMasks: svg.querySelectorAll('mask').length,
        };
      });
      assert.ok(state.visiblePaths > 0);
      evidence.push({ second, ...state });
      await page.locator('figure').screenshot({ path: path.join(revision, `sample-${second}.png`) });
    }
    assert.notDeepEqual(evidence[1].camera, evidence[2].camera);
    assert.ok(evidence.some(item => item.pen === 'visible'));
    assert.deepEqual(evidence[2].texts.filter(text => text.startsWith('ORDER')).sort(), ['ORDER #41', 'ORDER #42']);
    assert.deepEqual(evidence[5].texts.filter(text => text.startsWith('ORDER')), ['ORDER #41']);
    if(duration===60)assert.ok(evidence[5].brushMasks>25,'Pen outlines must be active in the lesson');
    assert.deepEqual(issues, []);
    await writeFile(path.join(revision, 'browser-check.json'), JSON.stringify(evidence, null, 2));
    console.log('Edge verified live playback, sequential strokes, camera changes, and the order counts.');
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
