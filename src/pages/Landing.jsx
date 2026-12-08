import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '../i18n';
import { getCv, getTimeline } from '../content';

// 첫 페이지: 화면 세로 가운데에 프로젝트 썸네일 한 줄이 왼쪽으로 천천히 흐른다 (11/22 사용자 결정 — 전엔 이름만,
//   여러 줄도 만들어 봤다가 한 줄로, 큰 이름도 뺌)
// - 마우스를 올리면 줄이 멈추고, 올린 사진에 기간 · 제목, 나머지는 흐려짐
// - 누르면 그 프로젝트로. 사진은 각 프로젝트 썸네일 (목록에서 숨긴 프로젝트는 빠짐)
// - 기기의 "움직임 줄이기" 설정이면 흐르지 않음 (index.css "첫 페이지")
// 이름은 content/cv/cv.yaml 의 landing_name (없으면 name)

// 사진 한 장이 화면 오른쪽 끝에서 들어와 왼쪽 끝으로 다 나가기까지 걸리는 최소 시간(초).
// 흐르는 속도는 "사진 한 장이 16초에 자기 폭만큼"이라, 좁은 화면에선 사진이 화면을 더 빨리 지나가 보인다
// (1440×900 약 48초, 휴대폰 약 31초) → 그보다 빨라지지 않게 늦춘다. 넓은 화면은 그대로
// (12/8 사용자 "화면이 작아지면 제일 처음 슬라이드 나오는 속도 늦춰야 할 듯")
const MIN_CROSS_SECONDS = 48;

// 줄 하나 = 사진 묶음을 두 번 이어 붙이고 묶음 하나 길이만큼(-50%) 옮기기를 반복 → 끊김 없이 흐름
const MarqueeRow = ({ items, secondsPerItem }) => {
  const rowRef = useRef(null);
  const trackRef = useRef(null);
  const style = { '--landing-duration': `${items.length * secondsPerItem}s` };

  // 화면 크기가 바뀔 때마다 재생 속도만 바꿈 (updatePlaybackRate 는 지금 위치를 그대로 두어 튀지 않음)
  useEffect(() => {
    const row = rowRef.current;
    const track = trackRef.current;
    if (!row || !track || typeof ResizeObserver === 'undefined') return undefined;
    const update = () => {
      const anim = track.getAnimations().find((a) => a.animationName === 'landing-flow');
      const item = track.firstElementChild;
      if (!anim || !item) return; // "움직임 줄이기" 설정이면 애니메이션이 없음
      const w = item.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(item).marginRight) || 0;
      if (!w) return;
      const cross = (secondsPerItem * (row.clientWidth + w)) / (w + gap);
      const rate = Math.min(1, cross / MIN_CROSS_SECONDS);
      if (Math.abs(anim.playbackRate - rate) > 0.01) anim.updatePlaybackRate(rate);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => observer.disconnect();
  }, [items.length, secondsPerItem]);

  return (
    <div className="landing-row" ref={rowRef}>
      <div className="landing-track" style={style} ref={trackRef}>
        {[0, 1].map((copy) =>
          items.map((project, i) => (
            <Link
              key={`${copy}-${i}`}
              to={`/project/${project.id}`}
              className={project.thumbnailOutline ? 'landing-item thumb-outline' : 'landing-item'}
              aria-hidden={copy === 1 ? 'true' : undefined}
              tabIndex={copy === 1 ? -1 : undefined}
            >
              <img
                src={project.thumbnailSrc}
                alt=""
                decoding="async"
                style={{ objectPosition: project.thumbnailPosition }}
              />
              <span className="landing-caption">
                <span className="landing-caption-period">{project.period}</span>
                <span className="landing-caption-title">{project.title}</span>
              </span>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

const Landing = () => {
  const { lang } = useLang();
  const cv = getCv(lang);

  // 첫 페이지에 있는 동안만 스크롤 막기 (index.css html.is-landing)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('is-landing');
    return () => root.classList.remove('is-landing');
  }, []);

  // 사진이 적으면 화면 폭을 못 채우니 6장 이상이 되도록 반복
  const base = getTimeline(lang).filter((p) => p.thumbnailSrc);
  let set = base;
  while (set.length > 0 && set.length < 6) set = set.concat(base);
  const name = cv.landing_name || cv.name;
  // 소개 한 줄: 프로필 맨 위 소개(cv.yaml sections 중 text 가 있는 첫 칸)를 그대로 씀 (12/8 사용자 "반영해줘",
  //   처음 온 사람이 프로필까지 가지 않아도 무슨 일을 하는 사람인지 알게)
  const intro = (cv.sections || []).find((s) => s.text)?.text;

  return (
    <section className="landing">
      {/* 큰 이름은 화면에서 뺌 (11/22 사용자 결정, 상단 바에 이름 있음). 읽기 프로그램용으로만 남김 */}
      <h1 className="visually-hidden">{name}</h1>
      {intro && (
        <p className="landing-intro">
          {/* 문장마다 줄을 나눔 (한국어가 "프로토타입의 / 현장 테스트"처럼 중간에서 끊기지 않게) */}
          {intro.split(/(?<=[.!?])\s+/).map((sentence, i) => (
            <span key={i} className="landing-intro-line">{sentence}</span>
          ))}
        </p>
      )}
      {set.length > 0 && <MarqueeRow items={set} secondsPerItem={16} />}
    </section>
  );
};

export default Landing;
