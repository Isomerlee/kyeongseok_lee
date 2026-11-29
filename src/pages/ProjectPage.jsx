import React from 'react';
import { useParams, Link } from 'react-router-dom';
import HeroImage from '../components/HeroImage';
import RichText from '../components/RichText';
import ProjectBlocks from '../components/ProjectBlocks';
import { getProject } from '../content';
import { useLang } from '../i18n';
import { markMyName } from '../myName';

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
        <h1>{project.title}</h1>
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
