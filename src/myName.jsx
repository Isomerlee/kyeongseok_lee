import React from 'react';

// 팀 · 크레딧 · DJ 라인업 같은 이름 목록에서 경석 이름에 밑줄 (2026-11-29 사용자 요청 "내 이름에는 밑줄")
// 사이트에서 쓰는 경석 이름: 본명(한 · 영) + DJ 닉네임. 이름이 바뀌면 여기만 고친다 (CSS .my-name)
export const MY_NAMES = ['Kyeongseok Lee', '이경석', 'SOMERLEE'];

const pattern = new RegExp(`(${MY_NAMES.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');

// 글자 속 경석 이름만 <span class="my-name">으로 감싼다
export const markMyName = (text, keyPrefix = 'n') => {
  const s = String(text);
  if (!MY_NAMES.some((n) => s.includes(n))) return s;
  return s.split(pattern).map((part, i) =>
    MY_NAMES.includes(part) ? (
      <span key={`${keyPrefix}-${i}`} className="my-name">{part}</span>
    ) : (
      <React.Fragment key={`${keyPrefix}-${i}`}>{part}</React.Fragment>
    )
  );
};
