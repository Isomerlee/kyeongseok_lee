// 바둑판 사진(grid 블록) 만들기: npm run grid -- <카테고리>/<id> <이름>
//   예) npm run grid -- planning/usb event
//
// 원본 PROJ_Career/3_Website/source/<카테고리>/<id>/<이름>/ 안의 사진을
//   - content/projects/<카테고리>/<id>/images/<이름>/        크게 볼 사진: 긴 변 1600px · WebP 75
//   - content/projects/<카테고리>/<id>/images/<이름>/thumbs/ 바둑판 칸 사진: 360×240 이상 · WebP 55 (저화질)
// 로 만든다. 원본은 그대로 둔다 (source/ 는 배포되지 않음).
// 이미 만든 사진은 건너뛰고, 원본에서 지운 사진은 사이트에서도 지운다. 모두 다시 만들려면 끝에 --force.
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';

const [target, name] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const force = process.argv.includes('--force');
if (!target || !name) {
  console.error('사용법: npm run grid -- <카테고리>/<id> <이름>   예) npm run grid -- planning/usb event');
  process.exit(1);
}

const SRC = path.resolve('../source', target, name);
const OUT = path.resolve('content/projects', target, 'images', name);
const THUMBS = path.join(OUT, 'thumbs');
const EXT = /\.(jpe?g|png|webp|tiff?)$/i;
const FULL = { max: 1600, quality: 75 };
const THUMB = { width: 360, height: 240, quality: 55 };

const exists = async (p) => fs.access(p).then(() => true, () => false);
const mb = (n) => `${(n / 1048576).toFixed(1)}MB`;

if (!(await exists(SRC))) {
  console.error(`원본 폴더가 없음: ${SRC}`);
  process.exit(1);
}
await fs.mkdir(THUMBS, { recursive: true });

const sources = (await fs.readdir(SRC)).filter((f) => EXT.test(f)).sort();
const wanted = new Set(sources.map((f) => f.replace(EXT, '.webp')));

let made = 0;
let before = 0;
let after = 0;
const work = async (file) => {
  const out = file.replace(EXT, '.webp');
  const src = path.join(SRC, file);
  const full = path.join(OUT, out);
  const thumb = path.join(THUMBS, out);
  if (!force && (await exists(full)) && (await exists(thumb))) return;

  const input = sharp(src, { limitInputPixels: false }).rotate(); // 사진 회전 정보(EXIF) 반영
  await input
    .clone()
    .resize({ width: FULL.max, height: FULL.max, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: FULL.quality })
    .toFile(full);
  await input
    .clone()
    .resize({ width: THUMB.width, height: THUMB.height, fit: 'outside' })
    .webp({ quality: THUMB.quality })
    .toFile(thumb);

  const sizes = await Promise.all([src, full, thumb].map((p) => fs.stat(p).then((s) => s.size)));
  before += sizes[0];
  after += sizes[1] + sizes[2];
  made += 1;
  console.log(`${file}  ${mb(sizes[0])} → ${mb(sizes[1])} + 칸 ${(sizes[2] / 1024).toFixed(0)}KB`);
};

// 4장씩 동시에
const queue = [...sources];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await work(queue.shift());
  })
);

// 원본에서 빠진 사진은 사이트에서도 지움
let removed = 0;
for (const dir of [OUT, THUMBS]) {
  for (const f of await fs.readdir(dir)) {
    if (f.endsWith('.webp') && !wanted.has(f)) {
      await fs.unlink(path.join(dir, f));
      removed += 1;
    }
  }
}

console.log(`\n${sources.length}장 중 ${made}장 새로 만듦 (${mb(before)} → ${mb(after)})${removed ? `, 지운 파일 ${removed}개` : ''}`);
console.log(`사이트 폴더: ${OUT}`);
