import React, { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCategories, getTimeline } from '../content';
import { useLang } from '../i18n';

// All Work — 세로 연표 (index.css "All Work 연표", 11/22)
// - 가운데 세로선이 시간 축. 위가 최신, 아래로 갈수록 예전 작업. 해가 바뀌는 자리에 연도 표시
// - 선 왼쪽 = 첫 번째 카테고리(Design Work), 오른쪽 = 두 번째(Planning Work) — category.yaml 의 order
// - 마우스를 올리면 사진 바깥쪽 옆으로 기간 · 제목이 나오고, 나머지 사진은 흐려진다 (설명은 잘려서 뺌, 11/22)
//   누르면 바로 프로젝트로 간다. 마우스가 없거나 화면이 좁으면 사진 아래에 기간 · 제목이 늘 보인다
// - 넓은 화면(마우스 + 1000px 이상)은 워크마다 2열까지 (11/26, 11/25엔 3열 · 한 화면에 맞춤): 축 위 점 간격은 모두 같게,
//   열은 아래 placeCol. 그보다 좁으면 워크마다 1열 (index.css "2열 배치")
// - project.yaml 에 follows: <앞 프로젝트 id> 가 있으면 두 사진을 점선으로 잇는다 (11/26, Along → U-BUS 후속 연구)

// 2열 배치 계산 (11/26 사용자 요청: "스크롤 돼도 되니까 간격 더 벌리고 2열까지만") — 단위는 사진 높이(H)
// 축 위 점 간격은 모두 STEP 으로 같다 (11/22 사용자 결정: 간격은 일정하게).
// 사진은 같은 열 앞 사진과 GAP 이상 떨어지는 열 중 축에 가장 가까운 열에 넣는다 → 같은 쪽이 이어지면 축 → 바깥 → 축 지그재그.
// STEP = (1 + GAP) / 2 이면 같은 쪽 2개가 이어져도 2열이면 늘 들어간다 (셋째는 다시 첫 열).
// 11/25 3열 판은 GAP 0.07 · STEP 0.357 (점 간격 약 32px), 지금은 GAP 0.2 · STEP 0.6
// 바깥 열 사진의 가로선은 안쪽 열 사진 뒤로 지나간다. 마우스를 올린 사진의 선은 위로 올라와 끝까지 보인다
const GAP = 0.2;
const COLS = 2;
const STEP = (1 + GAP) / COLS;
const newYearState = () => ({
  prevTop: null,
  left: Array(COLS).fill(-Infinity),
  right: Array(COLS).fill(-Infinity),
});
const EPS = 1e-6;
const placeCol = (state, side) => {
  const bottoms = state[side];
  const top = state.prevTop === null ? 0 : state.prevTop + STEP;
  let col = bottoms.findIndex((bottom) => top + EPS >= bottom + GAP);
  if (col === -1) col = 0; // STEP 이 위 값이면 생기지 않음
  bottoms[col] = top + 1;
  state.prevTop = top;
  return col;
};

// 이어지는 두 프로젝트를 잇는 점선 (11/26, 마우스를 올렸을 때만 보임 — 사용자: "후속 연구" 글은 빼고 점선만).
// 11/26 사용자: "옆으로 나오지 말고 상하로 짧게" (처음엔 바깥쪽 [ 모양이었음) + "나란히 없으면 ㄱ자로 꺾어서, 제목이랑 안 겹치게"
// - 위아래로 놓였으면(같은 열) 위 사진 아래 끝 → 아래 사진 위 끝을 세로로 짧게. 위 사진 아래 끝은 카드 끝(좁은 화면에선 아래 설명까지 지나서)
// - 나란하지 않으면(2열 지그재그로 대각선 이웃 — 리부트 남구를 숨기니 U-BUS 가 Along 왼쪽 아래 둘째 열로 감) ㄱ자,
//   위 사진 밑에서 (11/26 사용자 "Along 밑으로 ㄱ자로 꺾도록", 그 전 판은 위 사진 옆 윗부분에서 나가 아래 사진 위로 내려갔음):
//   위 사진 아래 끝 정가운데에서 내려가 꺾어서 아래 사진의 마주 보는 옆 모서리로 들어간다.
//   들어가는 높이는 위 사진 아래 끝과 아래 사진 아래 끝의 가운데. 아래 사진 설명(제목)이 그쪽 옆에 나오면(뒤집힌 설명) 그 아래로
//   (아래 사진이 축으로 보내는 가로선을 한 번 가로지른다 — 위 사진 밑에서 나가 아래 사진 옆으로 가려면 피할 수 없음)
const LINK_R = 6; // 꺾이는 곳 둥글기
const linkPath = (a, b) => {
  const [upper, lower] = a.top <= b.top ? [a, b] : [b, a];
  const overlapLeft = Math.max(upper.left, lower.left);
  const overlapRight = Math.min(upper.right, lower.right);
  if (overlapRight > overlapLeft && lower.top >= upper.cardBottom) {
    const x = (overlapLeft + overlapRight) / 2;
    return `M ${x} ${upper.cardBottom} V ${lower.top}`;
  }
  const toLeft = lower.left + lower.right < upper.left + upper.right;
  const startX = (upper.left + upper.right) / 2; // 위 사진 아래 끝 정가운데에서 나감 (11/26 사용자 요청, 그 전엔 아래 사진 쪽으로 폭 1/5)
  const endX = toLeft ? lower.right : lower.left;
  let y = (Math.max(upper.bottom, lower.top) + lower.bottom) / 2;
  const captionOnThatSide = toLeft ? lower.captionLeft >= lower.right - 1 : lower.captionRight <= lower.left + 1;
  if (captionOnThatSide) y = Math.max(y, lower.captionBottom + 8);
  y = Math.min(y, lower.bottom - 6);
  if (y <= upper.bottom + LINK_R) return `M ${startX} ${upper.bottom} L ${endX} ${y}`; // 꺾을 자리가 없으면 곧게 (지금 배치에선 생기지 않음)
  const bendX = toLeft ? startX - LINK_R : startX + LINK_R;
  return `M ${startX} ${upper.bottom} V ${y - LINK_R} Q ${startX} ${y} ${bendX} ${y} H ${endX}`;
};

// 넓은 화면(2열 배치)에서 설명은 사진 바깥쪽에 한 줄로 나온다 (11/26 사용자: "풀 화면일 때 웬만하면 프로젝트 이름 줄바꿈 금지").
// 바깥쪽 화면 끝까지 자리가 모자라면 그 사진만 설명을 안쪽(축 쪽)으로 뒤집는다 (timeline-item--flip)
const WIDE = '(hover: hover) and (min-width: 1000px)'; // index.css "2열 배치" 와 같은 조건
const CAPTION_GAP = 12; // 사진과 설명 사이 (index.css 0.75rem)
const EDGE = 16;        // 화면 끝에서 띄울 만큼

const WorkTimeline = () => {
  const { lang } = useLang();
  const categories = getCategories(lang);
  const leftCategory = categories[0];
  const projects = getTimeline(lang);

  // 연표 항목 만들기: 해가 바뀔 때 연도를 끼운다
  // - tuck: 왼쪽 · 오른쪽이 번갈아 나오면 위아래로 살짝 겹침 (1열 화면)
  // - follow · col: 2열 화면에서 그해 첫 항목이 아님(→ STEP 간격으로 올라붙음) · 몇째 열인지 (0 = 축 가까이, placeCol)
  const entries = [];
  let lastYear = null;
  let lastSide = null;
  let layout = newYearState();
  projects.forEach((project) => {
    const year = project.date.slice(0, 4);
    if (year !== lastYear) {
      entries.push({ type: 'year', year });
      lastYear = year;
      lastSide = null;
      layout = newYearState();
    }
    const side = project.category === leftCategory?.key ? 'left' : 'right';
    const follow = lastSide !== null;
    const col = placeCol(layout, side);
    entries.push({ type: 'item', project, side, tuck: follow && lastSide !== side, follow, col });
    lastSide = side;
  });

  // 점선으로 이을 짝: follows 가 가리키는 프로젝트도 목록에 있을 때만 (숨긴 프로젝트면 안 그림)
  const ids = new Set(projects.map((p) => p.id));
  const links = projects
    .filter((p) => p.follows && ids.has(p.follows))
    .map((p) => ({ from: p.follows, to: p.id }));
  const linked = new Set(links.flatMap((l) => [l.from, l.to]));
  const linksKey = links.map((l) => `${l.from}>${l.to}`).join(',');

  // 사진 자리는 CSS 가 정하므로 그려진 뒤 잰다: 설명을 뒤집을 사진 · 점선 자리.
  // 연표 크기(화면 폭 · 글꼴 · 언어)가 바뀌면 다시 잰다. 설명 폭은 뒤집어도 같아서 다시 재도 되풀이되지 않는다
  const trackRef = useRef(null);
  const [linkShapes, setLinkShapes] = useState([]);
  const [flipped, setFlipped] = useState('');
  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    let alive = true;
    const wide = window.matchMedia(WIDE);
    const measure = () => {
      if (!alive) return;
      const base = track.getBoundingClientRect();
      const viewWidth = document.documentElement.clientWidth;

      const flips = [];
      if (wide.matches) {
        track.querySelectorAll('.timeline-item').forEach((item) => {
          const thumb = item.querySelector('.timeline-thumb');
          const caption = item.querySelector('.timeline-caption');
          if (!thumb || !caption) return;
          const r = thumb.getBoundingClientRect();
          const room = item.classList.contains('timeline-item--left') ? r.left - EDGE : viewWidth - r.right - EDGE;
          if (caption.offsetWidth + CAPTION_GAP > room) flips.push(item.dataset.project);
        });
      }
      const flipKey = flips.join(',');
      setFlipped((prev) => (prev === flipKey ? prev : flipKey));

      const box = (id) => {
        const item = track.querySelector(`[data-project="${id}"]`);
        const thumb = item?.querySelector('.timeline-thumb');
        if (!thumb) return null;
        const r = thumb.getBoundingClientRect();
        const card = item.querySelector('.timeline-card').getBoundingClientRect();
        const captionEl = item.querySelector('.timeline-caption');
        const caption = captionEl.getBoundingClientRect(); // 세로 자리는 transform(-50%) 포함한 이 값이 맞음
        // 가로 자리는 마우스를 올렸을 때 자리 (쉴 때는 transform 으로 12px 옆에 있음) → transform 을 빼는 offsetLeft 로
        const captionLeft = card.left + captionEl.offsetLeft - base.left;
        return {
          left: r.left - base.left,
          right: r.right - base.left,
          top: r.top - base.top,
          bottom: r.bottom - base.top,
          cardBottom: card.bottom - base.top,
          captionTop: caption.top - base.top, // 넓은 화면에선 사진 옆(세로 가운데), 좁은 화면에선 사진 아래
          captionBottom: caption.bottom - base.top,
          captionLeft,
          captionRight: captionLeft + captionEl.offsetWidth,
          side: item.classList.contains('timeline-item--left') ? 'left' : 'right',
        };
      };
      const shapes = linksKey
        ? linksKey.split(',').map((pair) => {
            const [from, to] = pair.split('>');
            const a = box(from);
            const b = box(to);
            if (!a || !b || a.side !== b.side) return null; // 다른 쪽끼리는 아직 안 그림 (지금은 Design 끼리만 있음)
            return { key: pair, d: linkPath(a, b) };
          }).filter(Boolean)
        : [];
      setLinkShapes(shapes);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    wide.addEventListener('change', measure);
    // 글꼴(Pretendard 한글 조각)이 늦게 받아지면 설명 폭이 바뀌어도 연표 크기는 그대로라 따로 다시 잰다
    document.fonts?.ready.then(measure);
    document.fonts?.addEventListener?.('loadingdone', measure);
    return () => {
      alive = false;
      observer.disconnect();
      wide.removeEventListener('change', measure);
      document.fonts?.removeEventListener?.('loadingdone', measure);
    };
  }, [linksKey, lang]);
  const flippedSet = new Set(flipped ? flipped.split(',') : []);

  return (
    // --tl-shift: 2열 화면에서 둘째 줄부터 앞 줄 아래 끝에서 올라붙는 정도 (사진 높이 단위, 음수) → 점 간격 = STEP
    // 맨 위 "Design Work | Planning Work" 이름 줄은 2026-11-29 사용자 요청으로 뺌 (왼쪽 = 디자인, 오른쪽 = 기획 배치는 그대로)
    <div className="work-timeline" style={{ '--tl-shift': String(STEP - 1) }}>
      <ol className="timeline-track" ref={trackRef}>
        {entries.map((entry) => {
          if (entry.type === 'year') {
            return (
              <li key={`year-${entry.year}`} className="timeline-year" aria-hidden="true">
                <span>{entry.year}</span>
              </li>
            );
          }
          const { project, side, tuck, follow, col } = entry;
          const classes = [
            'timeline-item',
            `timeline-item--${side}`,
            tuck && 'timeline-item--tuck',
            follow && 'timeline-item--follow',
            col > 0 && `timeline-item--col${col}`,
            linked.has(project.id) && 'timeline-item--linked',
            flippedSet.has(project.id) && 'timeline-item--flip',
          ].filter(Boolean).join(' ');
          return (
            <li key={project.id} className={classes} data-project={project.id}>
              <Link to={`/project/${project.id}`} className="timeline-card">
                {/* 사진 칸: 선 · 점 · 옆 설명이 이 칸의 세로 가운데(50%)에 맞춰진다 */}
                <span className="timeline-media">
                  <span className={project.thumbnailOutline ? 'timeline-thumb thumb-outline' : 'timeline-thumb'}>
                    {project.thumbnailSrc ? (
                      <img
                        src={project.thumbnailSrc}
                        alt=""
                        loading={project.id === projects[0]?.id ? 'eager' : 'lazy'}
                        fetchPriority={project.id === projects[0]?.id ? 'high' : undefined}
                        decoding="async"
                        style={{ objectPosition: project.thumbnailPosition }}
                      />
                    ) : (
                      <span className="timeline-thumb-empty">{project.title}</span>
                    )}
                  </span>
                  <span className="timeline-stem" aria-hidden="true">
                    <span className="timeline-dot" />
                  </span>
                </span>
                <span className="timeline-caption">
                  <span className="timeline-period">{project.period}</span>
                  <span className="timeline-title">{project.title}</span>
                </span>
              </Link>
            </li>
          );
        })}
        {/* 이어지는 프로젝트 점선 (맨 뒤에 두어 :first-child 연도 여백에 영향 없게) */}
        {linkShapes.length > 0 && (
          <li className="timeline-links" aria-hidden="true">
            <svg className="timeline-links-svg">
              {linkShapes.map((shape) => (
                <path key={shape.key} className="timeline-link" d={shape.d} />
              ))}
            </svg>
          </li>
        )}
      </ol>
    </div>
  );
};

export default WorkTimeline;
