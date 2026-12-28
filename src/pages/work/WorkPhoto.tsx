import type { WorkProject } from './workProjects';

/** A project's photo. It fills whatever frame the full stop opens into. */
export default function WorkPhoto({ project }: { project: WorkProject }) {
  return <img src={project.photo} alt="" decoding="async" draggable={false} data-project={project.id} />;
}
