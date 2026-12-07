const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const fail = (message, status = 400) => Object.assign(new Error(message), { status });

async function readImage(req) {
  const mime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_TYPES.has(mime)) throw fail('Оберіть фото у форматі PNG, JPG або WebP.', 415);
  const declaredSize = Number(req.headers['content-length'] || 0);
  if (declaredSize > MAX_SIZE) throw fail('Фото має бути не більшим за 8 МБ.', 413);
  const chunks = [];
  let size = 0;
  await new Promise((resolve, reject) => {
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_SIZE) {
        chunks.length = 0;
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => size > MAX_SIZE ? reject(fail('Фото має бути не більшим за 8 МБ.', 413)) : resolve());
    req.on('error', reject);
  });
  if (!size) throw fail('Файл фото порожній.');
  try {
    const image = sharp(Buffer.concat(chunks), { limitInputPixels: 24000000, failOn: 'warning' });
    const metadata = await image.metadata();
    const expected = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/webp': 'webp' }[mime];
    if (metadata.format !== expected) throw fail('Вміст файла не відповідає формату зображення.', 415);
    if (metadata.width < 160 || metadata.height < 90 || metadata.width > 8000 || metadata.height > 8000 || (metadata.pages || 1) > 1) {
      throw fail('Фото має бути статичним зображенням щонайменше 160×90 пікселів.');
    }
    return await image.rotate().resize(1800, 1200, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  } catch (error) {
    if (error.status) throw error;
    throw fail('Не вдалося прочитати зображення. Перевірте файл і спробуйте ще раз.');
  }
}

function filename() { return `${crypto.randomUUID()}.webp`; }
function save(dataDir, file, buffer) {
  const dir = path.join(dataDir, 'title-stills');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), buffer, { mode: 0o600, flag: 'wx' });
}
function remove(dataDir, file) {
  if (!/^[a-f0-9-]{36}\.webp$/i.test(file || '')) return;
  try { fs.unlinkSync(path.join(dataDir, 'title-stills', file)); }
  catch (error) { if (error.code !== 'ENOENT') console.error('Title still cleanup failed.'); }
}
function storedFilename(url) {
  const match = typeof url === 'string' && url.match(/^\/api\/title-stills\/([a-f0-9-]{36}\.webp)$/i);
  return match ? match[1] : null;
}

module.exports = { readImage, filename, save, remove, storedFilename };
