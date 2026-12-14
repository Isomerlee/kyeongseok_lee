import React from 'react';
import ImageGallery from './ImageGallery';
import PhotoGrid from './PhotoGrid';
import RichText from './RichText';
import YouTube from './YouTube';
import { useLang } from '../i18n';
import { markMyName } from '../myName';

const gridStyle = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' };
const videoBoxStyle = {
  backgroundColor: 'var(--border-color)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: '4px',
  overflow: 'hidden',
};

const Gallery = ({ block, projectDir }) =>
  block.images.length > 0 ? (
    <>
      <ImageGallery images={block.images} fit={block.fit} />
      {block.caption && <p className="block-caption">{block.caption}</p>}
    </>
  ) : (
    <div className="placeholder-box placeholder-hero" style={{ height: '300px' }}>
      '{projectDir}/images/' 폴더에 {block.gallery}1.jpg ~ {block.gallery}10.jpg 파일을 넣어주시면 갤러리가 나타납니다!
    </div>
  );

// natural: true (2026-12-01 U-BUS 포스터 실물 사진에 다운로드를 합침) → 16:9 칸 대신 사진 비율 그대로,
// 마우스가 없어도 받을 수 있는 걸 알게 오른쪽 아래에 작은 "PDF" 표시
const PaperCard = ({ item }) => {
  const { t } = useLang();
  const natural = Boolean(item.natural && item.thumbnailSrc);
  const ext = (item.file || '').split('.').pop().toUpperCase();
  return (
  <a href={item.url} download={item.file} style={{ display: 'block', textDecoration: 'none' }}>
    <div
      className={natural ? 'paper-card--natural' : 'placeholder-hero'}
      style={{
        ...videoBoxStyle,
        ...(natural ? { display: 'block' } : {}),
        marginBottom: natural ? 0 : '1rem',
        backgroundColor: 'var(--hover-bg)',
        border: '1px solid var(--border-color)',
        color: 'var(--text-color)',
        cursor: 'pointer',
        position: 'relative',
      }}
      onMouseEnter={(e) => {
        const overlay = e.currentTarget.querySelector('.download-overlay');
        if (overlay) overlay.style.opacity = '1';
      }}
      onMouseLeave={(e) => {
        const overlay = e.currentTarget.querySelector('.download-overlay');
        if (overlay) overlay.style.opacity = '0';
      }}
    >
      {item.thumbnailSrc ? (
        <img
          className="paper-thumb-img"
          loading="lazy"
          src={item.thumbnailSrc}
          alt={`${item.label || item.file || 'File'} Thumbnail`}
          style={
            natural
              ? { width: '100%', height: 'auto', display: 'block' }
              : { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }
          }
        />
      ) : (
        <div style={{ padding: '2rem', textAlign: 'center', width: '100%' }}>
          {/* 문서 아이콘 (이모지 대신 SVG, 11/29 Hallmark polish 30a) */}
          <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true" style={{ marginBottom: '1rem', color: 'var(--secondary-text)' }}>
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5M9 13h6M9 17h6" />
          </svg>
          <h3 style={{ margin: 0, fontSize: '1.2rem' }}>{item.label || 'File'}</h3>
          {item.thumbnail && (
            <p style={{ margin: 0, marginTop: '0.5rem', fontSize: '0.9rem', color: 'var(--secondary-text)' }}>
              '{item.thumbnail}' 이미지를 넣어주세요
            </p>
          )}
        </div>
      )}
      {natural && (
        <span className="paper-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
          </svg>
          {ext}
        </span>
      )}
      <div
        className="download-overlay"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          backgroundColor: 'rgba(0, 0, 0, 0.4)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: '0',
          transition: 'all 0.3s ease',
          fontWeight: '300',
          fontSize: '1.05rem',
          letterSpacing: '1px',
          color: '#ffffff',
          pointerEvents: 'none',
        }}
      >
        {t('clickToDownload')}
      </div>
    </div>
  </a>
  );
};

// single: 섹션 오른쪽 칸(side)에 넣을 때는 한 줄에 하나씩
// label 이 없으면 카드 아래 이름 줄도 없음. caption 은 사진 설명처럼 왼쪽 작은 글씨 (2026-12-01)
const Media = ({ block, title, single = false }) => (
  <div>
    <div style={single ? { ...gridStyle, gridTemplateColumns: 'minmax(0, 1fr)' } : gridStyle}>
      {block.items.map((item, i) => (
        <div key={i}>
          {item.video ? (
            <div className="placeholder-hero" style={{ ...videoBoxStyle, marginBottom: '1rem' }}>
              <YouTube id={item.video} title={`${title} ${item.label || 'Video'}`} />
            </div>
          ) : (
            <PaperCard item={item} />
          )}
          {item.label && <p style={{ textAlign: 'center', margin: 0, fontWeight: '400' }}>{item.label}</p>}
        </div>
      ))}
    </div>
    {block.caption && <p className="block-caption">{block.caption}</p>}
  </div>
);

const Credit = ({ block }) => (
  <div className="credit-block">
    {block.lines.map((line, li) => (
      <React.Fragment key={li}>
        {li > 0 && <br className="desktop-only-br" />}
        {line.map((seg, si) => (
          <React.Fragment key={si}>
            {si > 0 && <span className="credit-separator">|</span>}
            <span className="credit-segment">{markMyName(seg, `c${li}-${si}`)}</span>
          </React.Fragment>
        ))}
      </React.Fragment>
    ))}
  </div>
);

const VideoGroups = ({ block, title }) =>
  block.groups.map((group, gi) => (
    <div key={gi} style={{ marginBottom: '4rem' }}>
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{group.name}</h3>
        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--secondary-text)', marginTop: '0.25rem' }}>{group.address}</p>
      </div>
      <div style={gridStyle}>
        {(group.videos || []).map((id, vi) => (
          <div key={vi} className="placeholder-hero" style={{ ...videoBoxStyle, marginBottom: 0 }}>
            <YouTube id={id} title={`${title} Video - ${group.name} ${vi + 1}`} />
          </div>
        ))}
      </div>
    </div>
  ));

// 글 섹션 (11/23, 케이스 스터디용): 위에 번호 · 제목, 아래 숫자 · 글 · 항목 · 인용 · 작은 메모 (한 칸)
// aside: 바로 뒤 블록에 side: true 가 있으면 그 사진 · 카드를 글 오른쪽 칸에 작게 (2열, 11/25)
// 섹션 제목 위 01 · 02 번호는 뺌 (11/29 Hallmark polish 54: 제목 위 작은 글은 눈썹처럼 읽힘)
// below: side: left 인 블록은 왼쪽 글 아래에 작게 (2026-12-01 사용자 "포스터 다운로드를 왼쪽 열로")
const Section = ({ block, aside = [], below = [] }) => (
  <div className={`project-section${aside.length > 0 ? ' project-section--aside' : ''}`}>
    <div className="project-section__head">
      <h2 className="project-section__title">{block.title}</h2>
    </div>
    <div className="project-section__body">
      {block.stats.length > 0 && (
        <div className="project-stats">
          {block.stats.map((s, i) => (
            <div key={i} className="project-stat">
              <div className="project-stat__value">{s.value}</div>
              <div className="project-stat__label">{s.label}</div>
            </div>
          ))}
        </div>
      )}
      {block.text && <RichText text={block.text} />}
      {block.points.length > 0 && (
        <ul className="project-points">
          {block.points.map((p, i) => (
            <li key={i}>
              {p.title && <span className="project-points__title">{p.title}</span>}
              {p.text && <RichText text={String(p.text).trim()} />}
            </li>
          ))}
        </ul>
      )}
      {block.textAfter && <RichText text={block.textAfter} />}
      {block.quote && (
        <blockquote className="project-section__quote">
          {block.quoteLabel && <span className="project-section__quote-label">{block.quoteLabel}</span>}
          {block.quote}
        </blockquote>
      )}
      {block.note && <p className="project-section__note">{block.note}</p>}
      {below.length > 0 && <div className="project-section__below">{below}</div>}
    </div>
    {aside.length > 0 && <div className="project-section__aside">{aside}</div>}
  </div>
);

// 영상 파일 (film 블록, 2026-12-13 Along 홍보 영상): 소리 없는 반복 영상을 사진처럼 전체 폭으로.
// 화면에 35% 넘게 보이면 재생, 벗어나면 멈춤. 누르면 멈춤 / 다시 재생. 움직임 줄이기 설정이면 저절로 안 틀고 컨트롤을 보여 줌
const Film = ({ block, title }) => {
  const ref = React.useRef(null);
  const [reduce] = React.useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const paused = React.useRef(false);
  React.useEffect(() => {
    const video = ref.current;
    if (!video || reduce || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !paused.current) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.35 }
    );
    io.observe(video);
    return () => io.disconnect();
  }, [reduce]);
  const toggle = () => {
    const video = ref.current;
    if (!video || reduce) return;
    if (video.paused) {
      paused.current = false;
      video.play().catch(() => {});
    } else {
      paused.current = true;
      video.pause();
    }
  };
  if (!block.src) return null;
  return (
    <figure className="project-image project-film">
      <video
        ref={ref}
        src={block.src}
        poster={block.poster}
        muted
        loop
        playsInline
        preload="metadata"
        controls={reduce}
        onClick={toggle}
        aria-label={block.caption || `${title} film`}
      />
      {block.caption && <figcaption className="block-caption">{block.caption}</figcaption>}
    </figure>
  );
};

// 사진 한 장 (image 블록): 원래 비율 그대로 전체 폭
const SingleImage = ({ block, projectDir }) =>
  block.src ? (
    <figure
      className="project-image"
      style={block.width ? { maxWidth: block.width, marginLeft: 'auto', marginRight: 'auto' } : undefined}
    >
      <img src={block.src} alt={block.caption || block.name} loading="lazy" decoding="async" />
      {block.caption && <figcaption className="block-caption">{block.caption}</figcaption>}
    </figure>
  ) : (
    <div className="placeholder-box placeholder-hero" style={{ height: '300px' }}>
      '{projectDir}/images/' 폴더에 {block.name} 사진을 넣어주세요
    </div>
  );

// 블록 사이 간격: 기존 페이지 레이아웃과 같게 맞춤
const sectionStyle = (block, prev) => {
  if (block.type === 'section') return { marginTop: '5rem' };
  // 바둑판 사진: 영상 바로 뒤면 영상 아래 여백(4rem)으로 충분
  if (block.type === 'grid') return { marginTop: prev && prev.type === 'video' ? 0 : '3.5rem' };
  if (block.type === 'video' && prev && prev.type === 'grid') return { marginTop: '4rem' };
  if (block.type === 'image') return { marginTop: prev && prev.type === 'image' ? '1.5rem' : '2.5rem' };
  if (block.type === 'film') return { marginTop: '3.5rem' };
  if (prev && prev.type === 'section' && (block.type === 'gallery' || block.type === 'media')) {
    return { marginTop: '2.5rem', marginBottom: block.type === 'media' ? '4rem' : undefined };
  }
  if (block.type === 'gallery' && block.divider) {
    return { marginTop: '4rem', paddingTop: '4rem', borderTop: '1px solid var(--border-color)' };
  }
  if (block.type === 'gallery' && prev && prev.type === 'gallery') return { marginTop: '4rem' };
  if (block.type === 'media') return { marginTop: '3rem', marginBottom: '4rem' };
  return undefined;
};

const ProjectBlocks = ({ project }) => {
  const sections = [];

  // side: true 인 사진 · 카드는 바로 앞 글 섹션의 오른쪽 칸으로 옮긴다 (연달아 여러 개면 위아래로)
  // side: left 는 같은 섹션의 왼쪽 글 아래로 (2026-12-01)
  const attached = new Set();
  const asides = {};
  const belows = {};
  project.blocks.forEach((block, i) => {
    if (block.type !== 'section') return;
    const right = [];
    const left = [];
    for (let j = i + 1; j < project.blocks.length && project.blocks[j].side; j += 1) {
      const b = project.blocks[j];
      let el;
      if (b.type === 'image') el = <SingleImage key={j} block={{ ...b, width: '' }} projectDir={project.dir} />;
      else if (b.type === 'media') el = <Media key={j} block={b} title={project.title} single />;
      else break;
      (b.side === 'left' ? left : right).push(el);
      attached.add(j);
    }
    asides[i] = right;
    belows[i] = left;
  });

  project.blocks.forEach((block, i) => {
    if (attached.has(i)) return;
    const prev = project.blocks[i - 1];
    const key = `block-${i}`;
    let body;
    switch (block.type) {
      case 'section':
        body = <Section block={block} aside={asides[i]} below={belows[i]} />;
        break;
      case 'gallery':
        body = <Gallery block={block} projectDir={project.dir} />;
        break;
      case 'image':
        body = <SingleImage block={block} projectDir={project.dir} />;
        break;
      case 'film':
        body = <Film block={block} title={project.title} />;
        break;
      case 'grid':
        body = <PhotoGrid block={block} />;
        break;
      case 'media':
        body = <Media block={block} title={project.title} />;
        break;
      case 'video':
        body = (
          <div className="hero-image" style={{ borderRadius: '4px', overflow: 'hidden', backgroundColor: 'var(--border-color)', aspectRatio: '16/9', marginBottom: '4rem' }}>
            <YouTube id={block.id} title={`${project.title} Main Video`} />
          </div>
        );
        break;
      case 'videos':
        body = (
          <div style={{ ...gridStyle, marginTop: '2rem' }}>
            {block.ids.map((id, vi) => (
              <div key={vi} className="placeholder-hero" style={{ ...videoBoxStyle, marginBottom: 0, aspectRatio: '16/9' }}>
                <YouTube id={id} title={`${project.title} Video ${vi + 1}`} />
              </div>
            ))}
          </div>
        );
        break;
      case 'video_groups':
        body = <VideoGroups block={block} title={project.title} />;
        break;
      case 'credit':
        // 크레딧은 바로 앞 블록(보통 갤러리)과 같은 영역에 붙인다
        if (sections.length > 0) {
          const last = sections[sections.length - 1];
          last.children.push(<Credit key={key} block={block} />);
          return;
        }
        body = <Credit block={block} />;
        break;
      default:
        return;
    }
    sections.push({ key, style: sectionStyle(block, prev), children: [body] });
  });

  return sections.map((s) => (
    <section key={s.key} style={s.style}>
      {s.children.map((child, ci) => (
        <React.Fragment key={ci}>{child}</React.Fragment>
      ))}
    </section>
  ));
};

export default ProjectBlocks;
