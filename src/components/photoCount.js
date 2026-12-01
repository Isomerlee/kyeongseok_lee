// 사진 번호 "01 / 06" (2026-12-01 사용자 요청, 레퍼런스 yiyunkang.com/work/greatanxiety)
// 자리 수는 전체 장 수에 맞추고 최소 두 자리: 6장 → 01 / 06, 48장 → 07 / 48, 120장 → 007 / 120
export const formatCount = (index, count) => {
  const width = Math.max(2, String(count).length);
  const pad = (n) => String(n).padStart(width, '0');
  return `${pad(index + 1)} / ${pad(count)}`;
};
