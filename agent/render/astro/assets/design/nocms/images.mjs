// Sizes of images, as described in IMAGES.md of the render modules
import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const WIDTHS = [480, 800, 1200, 1600];
const RASTER = /\.(jpe?g|png|webp)$/i;
const LIMIT = 1600;

// Returns { file, width, height, versions: [{ file or url, width }] } and registers the files for the output
export class Images {
  constructor(source, cache, settings) {
    Object.assign(this, { source, cache, settings, done: new Map(), files: new Map(), names: new Map() });
  }

  get(name, meta) {
    if (!this.done.has(name)) this.done.set(name, this.create(name, meta));
    return this.done.get(name);
  }

  add(name, file, source) { this.files.set(file, source); this.names.set(file, name); }

  copy(name) { this.add(name, name, path.join(this.source, name)); }

  async create(name, meta) {
    const source = path.join(this.source, name);
    const original = { file: name, width: meta.width, height: meta.height, versions: [] };
    let mode = this.settings.mode ?? 'output';
    const { url, widths, types, limitMB } = this.settings;
    if (mode === 'url') {
      const type = path.extname(name).slice(1).toLowerCase();
      if ((types && !types.includes(type)) || (limitMB && (await stat(source)).size > limitMB * 1e6)) mode = 'output';
    }
    if (!RASTER.test(name) || mode === 'server') { this.copy(name); return original; }
    if (mode === 'url') {
      this.copy(name);
      if (meta.width < WIDTHS[0]) return original;
      const offered = Array.isArray(widths) ? [...new Set(WIDTHS.map((w) => widths.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a))))] : WIDTHS;
      const versions = offered.filter((w) => w <= meta.width).sort((a, b) => a - b)
        .map((width) => ({ url: url.replaceAll('{path}', `media/${name}`).replaceAll('{width}', width), width }));
      if (!versions.length) return original;
      const largest = versions.at(-1);
      return { ...original, url: largest.url, width: largest.width, height: Math.round((meta.height * largest.width) / meta.width), versions };
    }
    const info = await sharp(source).metadata();
    if ((info.pages ?? 1) > 1) { this.copy(name); return original; }
    const { ext, name: stem } = path.parse(name);
    const make = async (width) => {
      const file = `${stem}-${width}${ext}`;
      const key = createHash('sha256').update(`1|${width}|`).update(await readFile(source)).digest('hex').slice(0, 24) + ext.toLowerCase();
      const target = path.join(this.cache, key);
      try { await stat(target); } catch {
        await mkdir(this.cache, { recursive: true });
        const image = sharp(source).autoOrient().resize({ width });
        const type = ext.toLowerCase();
        const data = await (type === '.png' ? image.png({ compressionLevel: 9 }) : type === '.webp' ? image.webp({ quality: 82 }) : image.jpeg({ quality: 82 })).toBuffer();
        await writeFile(target, data);
      }
      const size = await sharp(target).metadata();
      return { file, path: target, bytes: (await stat(target)).size, width: size.width, height: size.height };
    };
    let main = original;
    let bytes = (await stat(source)).size;
    if (meta.width > LIMIT) {
      const large = await make(LIMIT);
      main = { file: large.file, width: large.width, height: large.height, versions: [] };
      bytes = large.bytes;
      this.add(name, large.file, large.path);
    } else this.copy(name);
    const versions = [];
    for (const width of WIDTHS.slice(0, 3).reverse()) {
      if (width >= main.width) continue;
      const version = await make(width);
      if (version.bytes >= bytes) continue;
      bytes = version.bytes;
      this.add(name, version.file, version.path);
      versions.unshift({ file: version.file, width: version.width });
    }
    if (versions.length) versions.push({ file: main.file, width: main.width });
    return { ...main, versions };
  }

  // The files made from these images
  of(names) { return [...this.files].filter(([file]) => names.has(this.names.get(file))); }
}
