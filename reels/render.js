// Renders a reel page frame by frame into a 1080x1920 MP4.
// Usage: node render.js day1 [day2 ...]   (or: node render.js day1 --still 3.5  for one PNG)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const FPS = 30;

async function render(browser, name, still) {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.join(__dirname, name + '.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
  const duration = await page.evaluate(() => window.DURATION || 15);
  const seek = t => page.evaluate(t => {
    document.getAnimations().forEach(a => { a.pause(); a.currentTime = t * 1000; });
    if (window.onFrame) window.onFrame(t);
  }, t);

  if (still !== undefined) {
    await seek(still);
    await page.screenshot({ path: path.join(__dirname, 'out', `${name}-${still}s.png`) });
    await page.close();
    return;
  }

  const out = path.join(__dirname, 'out', name + '.mp4');
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(duration * FPS);
  for (let f = 0; f < total; f++) {
    await seek(f / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  await page.close();
  console.log(`${name}: ${total} frames, ${duration}s -> ${out}`);
}

(async () => {
  const args = process.argv.slice(2);
  const si = args.indexOf('--still');
  const still = si >= 0 ? parseFloat(args[si + 1]) : undefined;
  const names = si >= 0 ? args.slice(0, si) : args;
  const browser = await chromium.launch();
  await Promise.all(names.map(n => render(browser, n, still)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
