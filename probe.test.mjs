import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {sampleAnimateMotion} from './probe.mjs';

const svg = (group = '', motion = '<animateMotion dur="2s" repeatCount="indefinite" path="M0 20 H210"/>') =>
  `<svg width="250" height="80"><g>${group}<circle id="dot" r="5" cx="15" cy="20">${motion}</circle></g></svg>`;

test('measures active motion, a hidden target, and parent-only motion in Edge', async t=>{
  const browser = await chromium.launch({channel:'msedge', headless:true});
  t.after(()=>browser.close());
  const page = await browser.newPage({reducedMotion:'reduce', serviceWorkers:'block'});
  await page.route('**/*', route=>route.abort());
  await page.setContent(svg());
  const result = await sampleAnimateMotion(page);
  assert.equal(result.reduced,true);
  assert.equal(result.moving,1);
  assert.equal(result.targets[0].id,'dot');
  await page.locator('#dot').evaluate(el=>el.style.display='none');
  assert.deepEqual((await sampleAnimateMotion(page)).targets,[]);
  await page.setContent(svg(
    '<animateTransform attributeName="transform" type="translate" from="0 0" to="100 0" dur="2s" repeatCount="indefinite"/>',
    '<animateMotion begin="indefinite" dur="2s" path="M0 20 H210"/>'
  ));
  const stationary = await sampleAnimateMotion(page);
  assert.equal(stationary.targets.length,1);
  assert.equal(stationary.moving,0);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setContent(svg());
  assert.equal((await sampleAnimateMotion(page)).reduced,false);
  assert.equal((await sampleAnimateMotion(page)).moving,1);
});

test('rejects invalid check bounds before opening a page', ()=>{
  for(const durationMs of [0,5999,NaN]){
    assert.throws(()=>sampleAnimateMotion(null,{durationMs}),RangeError);
  }
  assert.throws(()=>sampleAnimateMotion(null,{epsilon:0}),RangeError);
});

