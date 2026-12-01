import React, { useEffect, useRef, useState } from 'react';
import Placeholder from './Placeholder';
import { formatCount } from './photoCount';

// fit: 'cover'(기본, 16:9로 꽉 채움) | 'contain'(세로로 긴 이미지도 잘리지 않게 전체 표시)
// 아래 줄: 사진마다 한 번씩만 (11/23 — 전엔 5칸을 채우려고 같은 사진을 돌려 보여서 사진이 적으면 반복돼 보였음).
// 고른 사진이 늘 줄 가운데 (2026-11-29 사용자 요청, 오음): 줄 양 끝에 빈 칸(CSS ::before · ::after)을 둬서
// 처음 열면 첫 장이 가운데에 있고, 누르면 그 사진이 가운데로 미끄러져 온다. 전엔 5장 넘을 때만 스크롤하고 첫 장은 왼쪽 끝에 붙어 있었음
// 큰 사진과 아래 줄 사이에 번호 "01 / 06" (2026-12-01 사용자 요청, 레퍼런스 yiyunkang.com/work/greatanxiety). 한 장이면 없음

const ImageGallery = ({ images, fit = 'cover' }) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const stripRef = useRef(null);

  useEffect(() => {
    const strip = stripRef.current;
    const thumb = strip?.querySelectorAll('.gallery-thumb')[selectedIndex];
    if (!strip || !thumb) return;
    // 줄 안에서 썸네일 가운데가 줄 가운데에 오도록 (offsetLeft 는 줄이 기준 상자가 아니면 어긋나서 화면 좌표로 계산)
    const stripRect = strip.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    const left = strip.scrollLeft + (thumbRect.left - stripRect.left) - (strip.clientWidth - thumbRect.width) / 2;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip.scrollTo({ left, behavior: reduce ? 'auto' : 'smooth' });
  }, [selectedIndex]);

  if (!images || images.length === 0) return null;

  const currentImage = images[selectedIndex];

  return (
    <div className="image-gallery">
      <div className="gallery-main">
        {currentImage.src ? (
          <img src={currentImage.src} alt={currentImage.alt || 'Gallery image'} className="gallery-main-img" style={fit === 'contain' ? { objectFit: 'contain' } : undefined} />
        ) : (
          <Placeholder type="full" text={currentImage.alt} filename={currentImage.filename} />
        )}
      </div>

      {images.length > 1 && (
        <p className="gallery-count" aria-hidden="true">
          {formatCount(selectedIndex, images.length)}
        </p>
      )}

      {images.length > 1 && (
        <div
          ref={stripRef}
          className="gallery-thumbnails gallery-thumbnails--scroll"
        >
          {images.map((img, idx) => (
            <button
              type="button"
              key={idx}
              className={`gallery-thumb ${idx === selectedIndex ? 'active' : ''}`}
              onClick={() => setSelectedIndex(idx)}
              aria-label={formatCount(idx, images.length)}
              aria-current={idx === selectedIndex ? 'true' : undefined}
            >
              {img.src ? (
                <img src={img.src} alt="" loading="lazy" decoding="async" />
              ) : (
                <div className="thumb-placeholder-mini">
                  <span>{idx + 1}</span>
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageGallery;
