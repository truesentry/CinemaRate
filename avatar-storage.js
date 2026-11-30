const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const MAX_SIZE = 2 * 1024 * 1024;
function failure(message, status = 400) { return Object.assign(new Error(message), { status }); }
async function readImage(req) {
  const mime = (req.headers['content-type'] || '').split(';')[0].trim();
  if (!['image/png', 'image/jpeg'].includes(mime)) throw failure('Оберіть PNG або JPG.', 415);
  if (Number(req.headers['content-length']) > MAX_SIZE) throw failure('Файл перевищує 2 МБ.', 413);
  const chunks = []; let length = 0;
  await new Promise((resolve, reject) => {
    req.on('data', chunk => {
      length += chunk.length;
      if (length > MAX_SIZE) { reject(failure('Файл перевищує 2 МБ.', 413)); return; }
      chunks.push(chunk);
    });
    req.on('end', resolve); req.on('error', reject);
  });
  if (!length) throw failure('Файл порожній.');
  const buffer = Buffer.concat(chunks);
  try {
    const image = sharp(buffer, { limitInputPixels: 16000000, failOn: 'warning' });
    const meta = await image.metadata();
    if ((mime === 'image/png' && meta.format !== 'png') || (mime === 'image/jpeg' && meta.format !== 'jpeg')) throw failure('Вміст файла не відповідає формату PNG/JPG.', 415);
    if (meta.width < 32 || meta.height < 32 || meta.width > 4096 || meta.height > 4096 || (meta.pages || 1) > 1) throw failure('Зображення має бути статичним, від 32 до 4096 пікселів по кожній стороні.');
    return await image.rotate().resize(256, 256, { fit: 'cover' }).webp({ quality: 85 }).toBuffer();
  } catch (error) {
    if (error.status) throw error;
    throw failure('Не вдалося прочитати зображення. Оберіть справжній PNG/JPG до 16 млн пікселів.');
  }
}
function removeFile(directory, filename) {
  if (!/^[a-f0-9-]{36}\.webp$/.test(filename || '')) return;
  try { fs.unlinkSync(path.join(directory, filename)); } catch (error) { if (error.code !== 'ENOENT') console.error('Avatar cleanup failed.'); }
}
function saveAvatar(dataDir, user, buffer, saveUsers, users) {
  const directory = path.join(dataDir, 'avatars');
  fs.mkdirSync(directory, { recursive: true });
  const filename = crypto.randomUUID() + '.webp';
  const previous = user.avatar;
  try {
    fs.writeFileSync(path.join(directory, filename), buffer, { mode: 0o600, flag: 'wx' });
    user.avatar = filename;
    saveUsers(users);
  } catch (error) { user.avatar = previous; removeFile(directory, filename); throw error; }
  removeFile(directory, previous);
}
module.exports = { readImage, saveAvatar, removeFile };
