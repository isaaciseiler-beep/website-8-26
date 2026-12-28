import type { WorkProject } from './workProjects';

/** A project's 2.1:1 photo, with the subject in its left square. */
export default function WorkPhoto({ project }: { project: WorkProject }) {
  return <span className="work-crop"><img src={project.photo} alt="" decoding="async" draggable={false} data-project={project.id} /></span>;
}
