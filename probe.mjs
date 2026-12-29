export function sampleAnimateMotion(page, {durationMs = 400, epsilon = 0.15} = {}) {
  if (!Number.isFinite(durationMs) || durationMs < 100 || durationMs > 5000) {
    throw new RangeError('durationMs must be between 100 and 5000');
  }
  if (!Number.isFinite(epsilon) || epsilon <= 0) throw new RangeError('epsilon must be positive');
  return page.evaluate(async ({durationMs, epsilon}) => {
    const seen = new Map();
    const start = performance.now();
    do {
      await new Promise(resolve => requestAnimationFrame(resolve));
      for (const animation of document.querySelectorAll('svg animateMotion')) {
        const target = animation.targetElement || animation.parentElement;
        if (!target?.checkVisibility?.({ opacityProperty: true, visibilityProperty: true })) continue;
        const parent = target.parentElement?.getScreenCTM?.();
        const child = target.getScreenCTM?.();
        if (!parent || !child) continue;
        // Remove page scroll, ancestor motion and zoom from the target position.
        const m = parent.inverse().multiply(child);
        const point = [m.e, m.f];
        if (!point.every(Number.isFinite)) continue;
        let item = seen.get(target);
        if (!item) {
          item = {id: target.id || null, initial: point, samples: 0, displacement: 0};
          seen.set(target, item);
        }
        item.samples++;
        item.displacement = Math.max(item.displacement, Math.hypot(point[0]-item.initial[0], point[1]-item.initial[1]));
      }
    } while (performance.now() - start < durationMs);
    const targets = [...seen.values()].map(({initial, ...item}) => ({
      ...item, moved: item.samples >= 2 && item.displacement > epsilon
    }));
    return {
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      targets,
      moving: targets.filter(t => t.moved).length
    };
  }, {durationMs, epsilon});
}

