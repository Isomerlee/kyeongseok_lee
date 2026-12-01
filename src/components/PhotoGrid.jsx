import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n';
import { formatCount } from './photoCount';

// 바둑판 사진 (grid 블록, 11/25 사용자 요청): 저화질 칸 사진을 촘촘히 붙이고, 누르면 화면 가득 크게 보기.
// 크게 보기: ← → 키 · 양옆 버튼 · 밀어서 넘기기, Esc · 바깥 누르면 닫힘. 양옆 사진은 미리 받아 둔다.

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const Lightbox = ({ images, index, onChange, onClose }) => {
  const { t } = useLang();
  const count = images.length;
  const boxRef = useRef(null);
  const closeRef = useRef(null);
  const touchX = useRef(null);

  const prev = useCallback(() => onChange((index - 1 + count) % count), [index, count, onChange]);
  const next = useCallback(() => onChange((index + 1) % count), [index, count, onChange]);

  // 열려 있는 동안 뒤 페이지 스크롤 막기 + 닫기 버튼에 초점
  useEffect(() => {
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = before;
    };
  }, []);

  // 키보드: Esc 닫기, ← → 넘기기, Tab 은 크게 보기 안의 버튼만 돈다
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === 'ArrowRight') next();
      else if (e.key === 'Tab' && boxRef.current) {
        const buttons = [...boxRef.current.querySelectorAll('button')];
        const i = buttons.indexOf(document.activeElement);
        e.preventDefault();
        buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, prev, next]);

  // 양옆 사진 미리 받기
  useEffect(() => {
    [index - 1, index + 1].forEach((i) => {
      const img = new Image();
      img.src = images[(i + count) % count].src;
    });
  }, [index, images, count]);

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) > 50) (dx > 0 ? prev : next)();
  };

  const img = images[index];
  return createPortal(
    <div
      ref={boxRef}
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={`${index + 1} / ${count}`}
      onClick={(e) => {
        if (e.target === e.currentTarget || e.target.classList.contains('lightbox__stage')) onClose();
      }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div className="lightbox__stage">
        <img
          key={img.src}
          className="lightbox__img"
          src={img.src}
          alt=""
          onLoad={(e) => e.currentTarget.classList.add('is-loaded')}
        />
      </div>
      <div className="lightbox__count">{formatCount(index, count)}</div>
      <button ref={closeRef} type="button" className="lightbox__btn lightbox__close" onClick={onClose} aria-label={t('closePhoto')}>
        <Icon d="M6 6l12 12M18 6L6 18" />
      </button>
      {count > 1 && (
        <>
          <button type="button" className="lightbox__btn lightbox__nav lightbox__nav--prev" onClick={prev} aria-label={t('prevPhoto')}>
            <Icon d="M15 5l-7 7 7 7" />
          </button>
          <button type="button" className="lightbox__btn lightbox__nav lightbox__nav--next" onClick={next} aria-label={t('nextPhoto')}>
            <Icon d="M9 5l7 7-7 7" />
          </button>
        </>
      )}
    </div>,
    document.body
  );
};

const PhotoGrid = ({ block }) => {
  const { t } = useLang();
  const [open, setOpen] = useState(null);
  const buttons = useRef([]);
  const { images, caption, columns, crop, width } = block;
  const count = images.length;

  // 닫으면 마지막으로 본 사진 칸으로 초점을 돌려준다
  const close = useCallback(() => {
    if (open !== null) buttons.current[open]?.focus({ preventScroll: true });
    setOpen(null);
  }, [open]);

  if (count === 0) return null;

  const className = ['photo-grid', columns ? 'photo-grid--fixed' : '', crop ? '' : 'photo-grid--natural'].filter(Boolean).join(' ');
  return (
    <figure className="photo-grid-block" style={width ? { maxWidth: width, marginLeft: 'auto', marginRight: 'auto' } : undefined}>
      <ul className={className} style={columns ? { '--grid-cols': columns } : undefined}>
        {images.map((img, i) => (
          <li key={img.name}>
            <button
              type="button"
              className="photo-grid__item"
              ref={(el) => {
                buttons.current[i] = el;
              }}
              onClick={() => setOpen(i)}
              aria-label={`${t('openPhoto')} ${i + 1} / ${count}`}
            >
              <img src={img.thumb} alt="" loading="lazy" decoding="async" />
            </button>
          </li>
        ))}
      </ul>
      {caption && <figcaption className="block-caption">{caption}</figcaption>}
      {open !== null && <Lightbox images={images} index={open} onChange={setOpen} onClose={close} />}
    </figure>
  );
};

export default PhotoGrid;
