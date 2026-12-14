// content/ 폴더(cv, projects)를 읽어서 사이트에서 쓰는 데이터로 바꾼다.
// 내용을 고칠 때는 이 파일이 아니라 content/ 안의 yaml · 이미지를 고치면 된다.
// 한국어: 각 yaml 의 ko: 아래 값이 한국어 화면에서 같은 이름의 값을 대신한다 (없으면 영문 그대로).
import { parse } from 'yaml';
import cvRaw from '../content/cv/cv.yaml?raw';

// 경로 구조: /content/projects/<카테고리>/<프로젝트-id>/...
const categoryFiles = import.meta.glob('/content/projects/*/category.yaml', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const projectFiles = import.meta.glob('/content/projects/*/*/project.yaml', {
  eager: true,
  query: '?raw',
  import: 'default',
});
const imageFiles = import.meta.glob('/content/projects/*/*/images/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', {
  eager: true,
  import: 'default',
});
// 바둑판 사진 (grid 블록, 11/25): images/<이름>/ 안 크게 볼 사진 + images/<이름>/thumbs/ 칸 사진 (npm run grid 로 만듦)
const gridFiles = import.meta.glob('/content/projects/*/*/images/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', {
  eager: true,
  import: 'default',
});
const gridThumbFiles = import.meta.glob('/content/projects/*/*/images/*/thumbs/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', {
  eager: true,
  import: 'default',
});
const attachmentFiles = import.meta.glob('/content/projects/*/*/*.pdf', {
  eager: true,
  query: '?url',
  import: 'default',
});
// 사이트에 직접 올리는 영상 (film 블록, 2026-12-13 Along 홍보 영상): 프로젝트 폴더 바로 아래 mp4
const filmFiles = import.meta.glob('/content/projects/*/*/*.mp4', {
  eager: true,
  query: '?url',
  import: 'default',
});

const categoryFromPath = (path) => path.split('/')[3];
const idFromPath = (path) => path.split('/')[4];
const fileName = (path) => path.split('/').pop();
const baseName = (path) => fileName(path).replace(/\.[^.]+$/, '');

// 영문 값 위에 ko: 값을 덮어쓴다
const localize = (data, lang) => {
  const { ko, ...base } = data || {};
  return lang === 'ko' && ko ? { ...base, ...ko } : base;
};

const imagesOf = (id) =>
  Object.keys(imageFiles)
    .filter((path) => idFromPath(path) === id)
    .map((path) => ({ name: baseName(path), src: imageFiles[path] }));

// side: true → 바로 위 글 섹션의 오른쪽 칸 (11/25), side: left → 같은 섹션 왼쪽 글 아래에 작게 (2026-12-01 U-BUS 포스터 카드)
const sideOf = (block) => (block.side === 'left' ? 'left' : Boolean(block.side));

// "final" → final1, final2, ... 순서대로
const galleryImages = (images, prefix) =>
  images
    .map((img) => ({ ...img, num: img.name.match(new RegExp(`^${prefix}(\\d+)$`))?.[1] }))
    .filter((img) => img.num !== undefined)
    .sort((a, b) => Number(a.num) - Number(b.num))
    .map(({ name, src }) => ({ src, alt: name }));

// grid: event → images/event/ 사진을 이름순으로, 칸에는 thumbs/ 의 같은 이름 사진 (없으면 큰 사진)
const gridImages = (category, id, name) => {
  const dir = `/content/projects/${category}/${id}/images/${name}/`;
  return Object.keys(gridFiles)
    .filter((p) => p.startsWith(dir))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .map((p) => ({ name: baseName(p), src: gridFiles[p], thumb: gridThumbFiles[`${dir}thumbs/${fileName(p)}`] || gridFiles[p] }));
};

const buildProject = (path, lang) => {
  const id = idFromPath(path);
  const category = categoryFromPath(path);
  const data = localize(parse(projectFiles[path]), lang);
  const images = imagesOf(id);
  const thumbnail = images.find((img) => img.name === `${id}_thumbnail` || img.name === 'thumbnail');

  const attachments = {};
  Object.keys(attachmentFiles)
    .filter((p) => idFromPath(p) === id)
    .forEach((p) => {
      attachments[fileName(p)] = attachmentFiles[p];
    });

  // 블록마다 ko: 를 둘 수 있다 (섹션 글 · 갤러리 설명처럼 블록 안 글만 한국어로 바꿀 때)
  const blocks = (data.blocks || []).map((raw) => {
    const block = localize(raw, lang);
    if (block.section) {
      return {
        type: 'section',
        title: String(block.section),
        text: block.text ? String(block.text).trim() : '',
        stats: block.stats || [],
        points: block.points || [],
        textAfter: block.text_after ? String(block.text_after).trim() : '',
        quote: block.quote ? String(block.quote).trim() : '',
        quoteLabel: block.quote_label || '',
        note: block.note ? String(block.note).trim() : '',
      };
    }
    // 넘기는 갤러리: gallery: final (final1, final2 …) 또는 gallery: [photo1, photo2] (images/ 안 사진 이름, 2026-12-01 리부트 남구)
    if (block.gallery) {
      const names = Array.isArray(block.gallery) ? block.gallery.map(String) : null;
      return {
        ...block,
        type: 'gallery',
        images: names
          ? names
              .map((n) => images.find((i) => i.name === n))
              .filter(Boolean)
              .map((i) => ({ src: i.src, alt: i.name }))
          : galleryImages(images, block.gallery),
      };
    }
    // 사진 한 장을 원래 비율 그대로 (갤러리처럼 넘기지 않음)
    if (block.image) {
      const img = images.find((i) => i.name === String(block.image));
      return {
        type: 'image',
        name: String(block.image),
        src: img?.src || null,
        caption: block.caption || '',
        width: block.width ? String(block.width) : '', // (선택) 폭 제한, 예: 36rem → 가운데 정렬
        side: sideOf(block), // (선택) 바로 위 글 섹션의 오른쪽 칸에 작게 (11/25), left 면 글 아래 (2026-12-01)
      };
    }
    // 바둑판 사진: grid: event (images/event/ 폴더) 또는 grid: [photo1, photo2] (images/ 안 사진 이름)
    if (block.grid) {
      const names = Array.isArray(block.grid) ? block.grid.map(String) : null;
      return {
        type: 'grid',
        images: names
          ? names
              .map((n) => images.find((i) => i.name === n))
              .filter(Boolean)
              .map((i) => ({ name: i.name, src: i.src, thumb: i.src }))
          : gridImages(category, id, String(block.grid)),
        caption: block.caption || '',
        columns: block.columns ? Number(block.columns) : 0, // (선택) 칸 수 고정. 없으면 화면 폭 따라 8 · 6 · 4
        crop: block.crop !== false, // crop: false → 칸을 3:2로 자르지 않고 사진 비율 그대로 (포스터 등)
        width: block.width ? String(block.width) : '', // (선택) 폭 제한 + 가운데
      };
    }
    if (block.media) {
      return {
        type: 'media',
        side: sideOf(block),
        caption: block.caption || '', // (선택) 카드 아래 설명 (2026-12-01)
        items: block.media.map((item) => ({
          ...item,
          url: item.file ? attachments[item.file] : undefined,
          thumbnailSrc: item.thumbnail ? images.find((img) => img.name === item.thumbnail)?.src : undefined,
        })),
      };
    }
    // 영상 파일: film: along_film.mp4 (+ poster: images/ 사진 이름, caption) → 화면에 보이면 소리 없이 반복 재생
    if (block.film) {
      const filmPath = Object.keys(filmFiles).find((p) => idFromPath(p) === id && fileName(p) === String(block.film));
      return {
        type: 'film',
        src: filmPath ? filmFiles[filmPath] : null,
        poster: block.poster ? images.find((img) => img.name === String(block.poster))?.src : undefined,
        caption: block.caption || '',
      };
    }
    if (block.video) return { type: 'video', id: block.video };
    if (block.videos) return { type: 'videos', ids: block.videos };
    if (block.video_groups) return { type: 'video_groups', groups: block.video_groups };
    if (block.credit) return { type: 'credit', lines: block.credit };
    return { type: 'unknown', raw: block };
  });

  return {
    id,
    category,
    dir: `content/projects/${category}/${id}`,
    title: data.title || id,
    subtitle: data.subtitle || '',
    year: data.year != null ? String(data.year) : '',
    date: data.date ? String(data.date) : String(data.year || ''),
    period: makePeriod(data, lang),
    tags: (data.tags || []).map(String),
    order: data.order ?? 999,
    hidden: Boolean(data.hidden),
    heroText: data.hero_text || 'Main Project Image',
    thumbnailSrc: thumbnail?.src || null,
    thumbnailPosition: data.thumbnail_position || 'center',
    thumbnailOutline: Boolean(data.thumbnail_outline), // (선택) 아주 어두운 썸네일: 다크 모드에서만 얇은 흰 외곽선 (11/25)
    meta: data.meta || {},
    description: data.description ? String(data.description).trim() : '',
    summary: makeSummary(data),
    hoverColor: data.hover_color || null,
    follows: data.follows ? String(data.follows) : null, // (선택) 이어지는 앞 프로젝트 id → All Work 연표에서 점선으로 이음 (11/26)
    blocks,
  };
};

// 카드 위 기간: '2026-06' → 2026.06, start 가 있으면 "2026.06 – 2026.11", ongoing 이면 "2026.09 – Present"
const monthLabel = (value) => String(value).replace('-', '.');
function makePeriod(data, lang) {
  const end = data.date ? String(data.date) : String(data.year || '');
  const endLabel = data.ongoing ? (lang === 'ko' ? '현재' : 'Present') : monthLabel(end);
  if (data.start && (data.ongoing || String(data.start) !== end)) return `${monthLabel(data.start)} – ${endLabel}`;
  return endLabel;
}

// 썸네일에 마우스를 올렸을 때 보이는 설명: summary 가 있으면 그것, 없으면 설명 첫 문단, 그것도 없으면 부제
function makeSummary(data) {
  if (data.summary) return String(data.summary).trim();
  if (data.description) {
    const first = String(data.description).trim().split(/\n\s*\n/)[0];
    return first.replace(/\*\*/g, '').replace(/\s*\n\s*/g, ' ').trim();
  }
  return data.subtitle || '';
}

const buildAll = (lang) => {
  // 빈 project.yaml = 배포 빌드에서 뺀 local_only 프로젝트 (vite.config.js, 11/29) → 건너뜀
  const projects = Object.keys(projectFiles)
    .filter((path) => String(projectFiles[path] || '').trim())
    .map((path) => buildProject(path, lang))
    .sort((a, b) => a.order - b.order);
  const visible = projects.filter((p) => !p.hidden);
  // Design / Planning 목록 순서: 끝난 달(date, 진행 중이면 끝날 예정인 달)이 늦을수록 앞, 같은 달이면 order
  // (11/26 사용자 요청 "끝난 프로젝트가 나중일수록 제일 최신". 전엔 order 만 봤음)
  const byEnd = (a, b) => b.date.localeCompare(a.date) || a.order - b.order;

  // 메인 화면 섹션: 카테고리 폴더마다 하나 (category.yaml 의 title, order)
  const categories = Object.keys(categoryFiles)
    .map((path) => {
      const key = categoryFromPath(path);
      const data = localize(parse(categoryFiles[path]), lang);
      return {
        key,
        title: data.title || key,
        nav: data.nav || data.title || key,
        order: data.order ?? 999,
        projects: visible.filter((p) => p.category === key).sort(byEnd),
      };
    })
    .filter((c) => c.projects.length > 0)
    .sort((a, b) => a.order - b.order);

  // All Work: 카테고리 섞어서 최신순 (date 내림차순 → 같은 달이면 카테고리 순서 → order)
  const categoryOrder = Object.fromEntries(categories.map((c) => [c.key, c.order]));
  const categoryTitle = Object.fromEntries(categories.map((c) => [c.key, c.title]));
  const timeline = visible
    .map((p) => ({ ...p, categoryTitle: categoryTitle[p.category] || p.category }))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (categoryOrder[a.category] ?? 999) - (categoryOrder[b.category] ?? 999) ||
        a.order - b.order
    );

  return { projects, categories, timeline, cv: localize(parse(cvRaw), lang) };
};

const byLang = { en: buildAll('en'), ko: buildAll('ko') };
const pick = (lang) => byLang[lang] || byLang.en;

export const getCategories = (lang) => pick(lang).categories;
export const getTimeline = (lang) => pick(lang).timeline;
export const getProject = (id, lang) => pick(lang).projects.find((p) => p.id === id);
export const getCv = (lang) => pick(lang).cv;
