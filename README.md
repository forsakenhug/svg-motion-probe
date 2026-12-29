# SVG Motion Probe

A small Playwright helper that reports whether rendered SVG `animateMotion` targets move while the browser advertises `prefers-reduced-motion: reduce`. Checking computed CSS and Web Animations alone can miss SVG motion paths.

```js
import assert from 'node:assert/strict';
import { sampleAnimateMotion } from './probe.mjs';

// Open the app in Playwright and trigger the animation before measuring.
const normal = await sampleAnimateMotion(page);
assert.ok(normal.moving > 0, 'positive control: the animation is actually running');

await page.emulateMedia({ reducedMotion: 'reduce' });
const reduced = await sampleAnimateMotion(page);
assert.equal(reduced.reduced, true);
assert.equal(reduced.moving, 0, 'SVG movement persisted in reduced-motion mode');
```

The result includes the number of moving targets, their observed displacements in local SVG units and the frame samples per target. The probe ignores hidden targets and removes ancestor transforms, so a translated outer group does not count as motion of a stationary target. A stationary result only covers the sampled window (400 ms by default) and current screen state. This is not a whole-page accessibility audit, and it does not test CSS animations, JavaScript canvas, shadow roots, or iframes.

## Verified case

[KubeLab #8](https://github.com/vinpuj/kubelab/issues/8), using that project's unmodified offline build from revision [cc2c17c](https://github.com/vinpuj/kubelab/tree/cc2c17cd7e27a497d31290095393c4e5aaf5feeb). In the simulator, focus **Traffic**, then press **End** to set it to 1,000. Edge still measures movement after switching the live page to reduced motion, at 390 and 1,360 px. The default untouched slider was not a reliable positive control. The KubeLab bundle is not included here.

The included tests use Node.js, Playwright and Microsoft Edge. Run `npm install --no-package-lock` in this folder, then `npm test`. No browser session credentials are used by the tests.

