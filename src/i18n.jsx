import React, { createContext, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

// 화면 고정 문구 (메뉴 · 버튼). 글 내용은 content/ 의 yaml 에서 ko: 로 번역한다.
const UI = {
  en: {
    profile: 'Profile',
    projects: 'Projects',
    portfolio: 'Portfolio',
    clickToDownload: 'Click to download',
    notFound: 'Project not found',
    backToProjects: 'Back to projects',
    menu: 'Menu',
    all: 'All Work',
    darkMode: 'Dark mode',
    lightMode: 'Light mode',
    contact: 'Contact',
    overview: 'Overview',
    cvPdf: 'CV (Korean)', // CV PDF는 한국어판 (11/23)
    openPhoto: 'View photo', // 바둑판 사진 · 크게 보기 (11/25)
    closePhoto: 'Close',
    prevPhoto: 'Previous photo',
    nextPhoto: 'Next photo',
  },
  ko: {
    profile: 'Profile',
    projects: '프로젝트',
    portfolio: '포트폴리오',
    clickToDownload: '클릭해서 다운로드',
    notFound: '프로젝트를 찾을 수 없어요',
    backToProjects: '프로젝트 목록으로',
    menu: '메뉴',
    all: 'All Work',
    darkMode: '다크 모드',
    lightMode: '라이트 모드',
    contact: '연락처',
    overview: '개요',
    cvPdf: 'CV',
    openPhoto: '사진 크게 보기',
    closePhoto: '닫기',
    prevPhoto: '이전 사진',
    nextPhoto: '다음 사진',
  },
};

// 순서 = 상단 바 버튼 순서 (KO / EN). 기본은 한국어 (11/25 사용자 요청, 전엔 영어 · EN / KO)
export const LANGS = ['ko', 'en'];
export const DEFAULT_LANG = 'ko';
// 저장 이름을 바꿔서 (전엔 'lang') 예전에 영어를 눌러 둔 브라우저도 한 번은 새 기본값(한국어)으로 열린다. 이후 고른 언어는 기억
const STORAGE_KEY = 'site-lang';

// 우선순위: 주소의 ?lang=en → 지난번 선택 → 한국어
const readSaved = () => {
  const fromUrl = new URLSearchParams(window.location.search).get('lang');
  if (LANGS.includes(fromUrl)) return fromUrl;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return LANGS.includes(saved) ? saved : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
};

const LanguageContext = createContext({ lang: DEFAULT_LANG, setLang: () => {}, t: (key) => UI[DEFAULT_LANG][key] || key });

export const LanguageProvider = ({ children }) => {
  const [lang, setLangState] = useState(readSaved);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // 한/영 전환 애니메이션 (11/22): 지원 브라우저는 화면 전체를 블러 크로스페이드 (index.css "한/영 전환")
  // 미지원 브라우저는 새 화면만 블러에서 선명하게. 움직임 줄이기 설정이면 바로 바꾼다
  const setLang = (next) => {
    if (next === lang) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 저장이 막혀 있어도 전환은 동작
    }
    const root = document.documentElement;
    const apply = () => {
      root.lang = next; // :root[lang="ko"] 글자 규칙이 새 화면에 바로 반영되게
      flushSync(() => setLangState(next));
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      apply();
      return;
    }
    if (document.startViewTransition) {
      root.classList.add('lang-switching');
      const transition = document.startViewTransition(apply);
      transition.finished.finally(() => root.classList.remove('lang-switching'));
      return;
    }
    root.classList.add('lang-fading');
    apply();
    window.setTimeout(() => root.classList.remove('lang-fading'), 500);
  };

  const t = (key) => UI[lang][key] || UI.en[key] || key;

  return <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>;
};

export const useLang = () => useContext(LanguageContext);
