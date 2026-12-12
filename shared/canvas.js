// Fit a canvas to its CSS box and give back a context scaled to a virtual size.

export function fitCanvas(canvas, virtualWidth, virtualHeight, maxDpr = 2) {
  const rect = canvas.getBoundingClientRect();
  const cssW = Math.max(1, Math.round(rect.width));
  const cssH = Math.max(1, Math.round(rect.height));
  const dpr = Math.min(globalThis.devicePixelRatio || 1, maxDpr);
  const pixelW = Math.round(cssW * dpr);
  const pixelH = Math.round(cssH * dpr);
  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }
  const ctx = canvas.getContext('2d', { alpha: false });
  const scale = Math.min(pixelW / virtualWidth, pixelH / virtualHeight);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  return { ctx, cssW, cssH, dpr, scale };
}
