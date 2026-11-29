import React from 'react';
import Placeholder from './Placeholder';

const HeroImage = ({ project }) =>
  project.thumbnailSrc ? (
    <div className={project.thumbnailOutline ? 'hero-image thumb-outline' : 'hero-image'}>
      <img src={project.thumbnailSrc} alt="Project Hero" fetchPriority="high" style={{ objectPosition: project.thumbnailPosition }} />
    </div>
  ) : (
    <Placeholder type="hero" text={project.heroText} filename={`${project.id}_thumbnail`} />
  );

export default HeroImage;
