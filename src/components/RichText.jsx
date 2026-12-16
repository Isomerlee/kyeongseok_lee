import React from 'react';
import { markMyName } from '../myName';

// yaml 본문 텍스트를 화면용으로 바꾼다.
// 줄바꿈 1번 → 줄바꿈, 빈 줄 → 문단 간격, **굵게** → 굵은 글씨, 경석 이름 → 밑줄 (src/myName.jsx, 11/29)
// [글자](https://…) → 새 탭으로 열리는 바깥 링크 (2026-12-16, Along 전시 섹션의 학과 소식 글)
const LINK = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/;
const renderInline = (line, keyPrefix) =>
  line.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g).map((part, i) => {
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{markMyName(part.slice(2, -2), key)}</strong>;
    }
    const link = part.match(LINK);
    if (link) {
      return (
        <a key={key} className="text-link" href={link[2]} target="_blank" rel="noopener noreferrer">
          {link[1]}
        </a>
      );
    }
    return <React.Fragment key={key}>{markMyName(part, key)}</React.Fragment>;
  });

const RichText = ({ text }) => {
  if (!text) return null;
  const lines = text.split('\n');
  return (
    <p>
      {lines.map((line, i) => (
        <React.Fragment key={i}>
          {i > 0 && <br />}
          {renderInline(line, i)}
        </React.Fragment>
      ))}
    </p>
  );
};

export default RichText;
