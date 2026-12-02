const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const MAX_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function failure(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

async function readImage(req) {
  const mime = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!ALLOWED_TYPES.has(mime)) throw failure('Оберіть PNG, JPG або WebP.', 415);
  if (Number(req.headers['content-length']) > MAX_SIZE) throw failure('Обкладинка має бути не більшою за 8 МБ.', 413);

  const chunks = [];
  let length = 0;
  let tooLarge = false;
  await new Promise((resolve, reject) => {
    req.on('data', chunk => {
      if (tooLarge) return;
      length += chunk.length;
      if (length > MAX_SIZE) {
        tooLarge = true;
        chunks.length = 0;
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => tooLarge ? reject(failure('Обкладинка має бути не більшою за 8 МБ.', 413)) : resolve());
    req.on('error', reject);
  });
  if (!length) throw failure('Файл обкладинки порожній.');

  const buffer = Buffer.concat(chunks);
  try {
    const image = sharp(buffer, { limitInputPixels: 24000000, failOn: 'warning' });
    const metadata = await image.metadata();
    const expected = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/webp': 'webp' }[mime];
    if (metadata.format !== expected) throw failure('Вміст файла не відповідає його формату.', 415);
    if (metadata.width < 80 || metadata.height < 120 || metadata.width > 6000 || metadata.height > 6000 || (metadata.pages || 1) > 1) {
      throw failure('Оберіть статичне зображення від 80×120 до 6000×6000 пікселів.');
    }
    return await image.rotate().resize(900, 1300, { fit: 'cover', position: 'attention' }).webp({ quality: 88 }).toBuffer();
  } catch (error) {
    if (error.status) throw error;
    throw failure('Не вдалося прочитати зображення. Перевірте файл і спробуйте ще раз.');
  }
}

function filename() {
  return `${crypto.randomUUID()}.webp`;
}

function save(dataDir, file, buffer) {
  const directory = path.join(dataDir, 'title-covers');
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, file), buffer, { mode: 0o600, flag: 'wx' });
}

function remove(dataDir, file) {
  if (!/^[a-f0-9-]{36}\.webp$/i.test(file || '')) return;
  try { fs.unlinkSync(path.join(dataDir, 'title-covers', file)); } catch (error) {
    if (error.code !== 'ENOENT') console.error('Title cover cleanup failed.');
  }
}

function storedFilename(url) {
  const match = typeof url === 'string' && url.match(/^\/api\/title-covers\/([a-f0-9-]{36}\.webp)$/i);
  return match ? match[1] : null;
}

module.exports = { readImage, filename, save, remove, storedFilename };
