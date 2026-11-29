import { useState } from 'react';
import { flushSync } from 'react-dom';

// 라이트 / 다크 테마. 처음 값은 index.html 의 인라인 스크립트가 화면 그리기 전에 정한다
// (지난번 선택 → 없으면 라이트. 2026-11-29 사용자 요청으로 기본 라이트, 전엔 기기 설정을 따르고 기기 설정이 바뀌면 같이 바뀌었음).
// 여기서는 전환과 저장만 한다.
const STORAGE_KEY = 'theme';

const current = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

export const useTheme = () => {
  const [theme, setThemeState] = useState(current);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    const apply = () => {
      document.documentElement.dataset.theme = next;
      flushSync(() => setThemeState(next)); // 아이콘까지 새 화면에 같이 담기게
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 저장이 막혀 있어도 전환은 동작
    }

    // 부드러운 전환: 지원 브라우저는 화면 전체를 살짝 크로스페이드 (index.css 의 ::view-transition)
    // 미지원 브라우저는 색만 잠깐 transition. 움직임 줄이기 설정이면 바로 바꾼다
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return apply();
    if (document.startViewTransition) {
      document.startViewTransition(apply);
      return undefined;
    }
    const root = document.documentElement;
    root.classList.add('theme-fading');
    apply();
    window.setTimeout(() => root.classList.remove('theme-fading'), 400);
    return undefined;
  };

  return { theme, toggleTheme };
};
