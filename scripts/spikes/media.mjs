import { randomBytes } from "node:crypto";
import sharp from "sharp";

const sampleCount = 10;
const width = 2_400;
const height = 1_600;
const maxSourceBytes = 10 * 1_000_000;
const maxPixels = 12_000_000;
const derivativeWidths = [320, 640, 1_200];
let sourceBytes = 0;
let derivativeBytes = 0;
let peakRss = process.memoryUsage().rss;
const started = performance.now();
const cpuStarted = process.cpuUsage();

for (let index = 0; index < sampleCount; index += 1) {
  // Rastgele piksel, sıkıştırmada zorlayıcı sentetik örnektir; gerçek ürün fotoğrafı değildir.
  const raw = randomBytes(width * height * 3);
  const source = await sharp(raw, { raw: { width, height, channels: 3 } }).jpeg({ quality: 88 }).toBuffer();
  const metadata = await sharp(source).metadata();
  if (source.length > maxSourceBytes || (metadata.width ?? 0) * (metadata.height ?? 0) > maxPixels) {
    throw new Error("Kaynak byte/piksel sınırını aştı");
  }
  sourceBytes += source.length;
  for (const targetWidth of derivativeWidths) {
    const output = await sharp(source).resize({ width: targetWidth, withoutEnlargement: true }).webp({ quality: 75 }).toBuffer();
    derivativeBytes += output.length;
  }
  peakRss = Math.max(peakRss, process.memoryUsage().rss);
}

const cpu = process.cpuUsage(cpuStarted);
console.log(JSON.stringify({
  kind: "synthetic-random-pixels",
  images: sampleCount,
  inputPixelsEach: width * height,
  maxSourceBytes,
  maxPixels,
  derivativeWidths,
  sourceBytes,
  derivativeBytes,
  wallMilliseconds: Math.round(performance.now() - started),
  cpuMilliseconds: Math.round((cpu.user + cpu.system) / 1_000),
  peakRssMegabytes: Math.round(peakRss / 1_000_000),
}, null, 2));
