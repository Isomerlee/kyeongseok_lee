import React from 'react';
import { useParams, Link } from 'react-router-dom';
import HeroImage from '../components/HeroImage';
import RichText from '../components/RichText';
import ProjectBlocks from '../components/ProjectBlocks';
import { getProject } from '../content';
import { useLang } from '../i18n';
import { markMyName } from '../myName';

// 제목에서 한글 글자만 한 단계 굵게 (index.css .title-hangul). 화면 언어가 아니라 글자로 나눠서,
// U-BUS 같은 영문 제목은 한/영 화면 모두 같은 굵기, "오음 (Oum)"은 한글만 굵게 (2026-11-30 사용자)
const HANGUL_RUN = /([ᄀ-ᇿ㄰-㆏가-힣]+(?:\s+[ᄀ-ᇿ㄰-㆏가-힣]+)*)/;
const markHangul = (text) =>
  String(text)
    .split(HANGUL_RUN)
    .map((part, i) => (i % 2 ? <span key={i} className="title-hangul">{part}</span> : part));

const ProjectPage = () => {
  const { id } = useParams();
  const { lang, t } = useLang();
  const project = getProject(id, lang);

  if (!project) {
    return (
      <div className="project-detail">
        <div className="project-header">
          <h1>{t('notFound')}</h1>
          <p className="project-subtitle">
            <Link to="/projects">{t('backToProjects')}</Link>
          </p>
        </div>
      </div>
    );
  }

  // 값이 '-'이거나 비어 있으면 그 항목은 빼고, 목록 값(예: Team: [A, B])은 한 줄에 하나씩
  const metaEntries = Object.entries(project.meta).filter(
    ([, value]) => value != null && String(value).trim() !== '' && String(value).trim() !== '-'
  );

  // key: 다른 프로젝트로 넘어가면 갤러리 상태를 새로 시작
  return (
    <div className="project-detail" key={project.id}>
      <div className="project-header">
        <h1>{markHangul(project.title)}</h1>
        <p className="project-subtitle">{project.subtitle}</p>
      </div>

      <HeroImage project={project} />

      <div className="project-content">
        {/* 개요: 왼쪽 역할 · 기간 등 항목 / 오른쪽 개요 글 (레퍼런스 Perry Wang 케이스 스터디, 11/23) */}
        <section className="project-overview">
          {metaEntries.length > 0 && (
            <dl className="project-overview__meta">
              {metaEntries.map(([label, value]) => (
                <div key={label} className="project-overview__item">
                  <dt className="project-overview__label">{label}</dt>
                  <dd className="project-overview__value">
                    {Array.isArray(value)
                      ? value.map((line) => <span key={line}>{markMyName(line)}</span>)
                      : markMyName(value)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {project.description && (
            <div className="project-overview__body">
              <h2 className="project-overview__title">{t('overview')}</h2>
              <RichText text={project.description} />
            </div>
          )}
        </section>

        <ProjectBlocks project={project} />
      </div>
    </div>
  );
};

export default ProjectPage;
