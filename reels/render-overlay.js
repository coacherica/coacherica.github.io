// Renders a transparent text/graphics page over a background video clip, with a warm film look.
// Usage: node render-overlay.js steps/steps.html <background.mp4> <out.mp4> [--start 0] [--still 3.5]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const FPS = 30;
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [pageFile, bg, out] = args;
const start = parseFloat(opt('--start', '0'));
const still = opt('--still');

// Warm, slightly faded film grade with soft grain and vignette
const GRADE = "eq=contrast=1.04:saturation=0.88:gamma=1.02," +
  "colorbalance=rs=.06:gs=.02:bs=-.06:rm=.05:bm=-.05:rh=.03:bh=-.04," +
  "curves=all='0/0.04 0.5/0.52 1/0.96'," +
  "noise=alls=7:allf=t,vignette=PI/5";

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  await page.goto('file://' + path.resolve(pageFile));
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => {}))));
  const duration = await page.evaluate(() => window.DURATION);
  const seek = t => page.evaluate(t => {
    document.getAnimations().forEach(a => { a.pause(); a.currentTime = t * 1000; });
    if (window.onFrame) window.onFrame(t);
  }, t);

  if (still !== undefined) {
    const t = parseFloat(still);
    await seek(t);
    const png = out.replace(/\.mp4$/, '') + `-${t}s.png`;
    const ov = png + '.overlay.png';
    await page.screenshot({ path: ov, omitBackground: true });
    await new Promise((res, rej) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(start + t), '-i', bg, '-i', ov,
      '-filter_complex', `[0:v]scale=1080:1920,${GRADE}[b];[b][1:v]overlay=0:0`, '-frames:v', '1', png], { stdio: 'inherit' })
      .on('close', c => (c ? rej(new Error('ffmpeg')) : res())));
    await browser.close();
    console.log(png);
    return;
  }

  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error',
    '-ss', String(start), '-t', String(duration), '-i', bg,
    '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-filter_complex', `[0:v]fps=${FPS},scale=1080:1920,${GRADE},fade=t=in:st=0:d=0.3[b];[b][1:v]overlay=0:0:shortest=1,format=yuv420p[v]`,
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(duration * FPS);
  for (let f = 0; f < total; f++) {
    await seek(f / FPS);
    const buf = await page.screenshot({ type: 'png', omitBackground: true });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  await browser.close();
  console.log(`${out}: ${total} frames`);
})().catch(e => { console.error(e); process.exit(1); });
