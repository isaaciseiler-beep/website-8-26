import { forwardRef, Suspense, useRef } from 'react';
import { lazyPart } from "@/lib/lazyPart";
import { AnimatePresence, motion, useIsPresent } from 'framer-motion';
import { useMotionPreference } from '@/hooks/useMotionPreference';
import { MOTION_DURATION, MOTION_EASE_ENTER } from '@/lib/motion';
import { useProjectVisualId } from '@/lib/projectVisualMotion';
import { matchesPortfolioSearch } from '@/lib/portfolioSearch';
import { evidenceFor } from '@/lib/portfolioEvidence';
import { sectionSearchParts } from '@/lib/portfolioRetrieval';
import { ChevronRight } from 'lucide-react';
import { publicProjects } from '@/lib/canvas';
import { blankBlock, type CanvasBlock } from '@/lib/genui';
import { representativeProjectImage } from './projectVisual';
export type LayoutProps={block:CanvasBlock;onChange:(block:CanvasBlock)=>void};

export function ProjectIndex({block,onChange}:LayoutProps){
  const searchRef=useRef<HTMLInputElement>(null);
  const query=block.search??'';
  const filtered=publicProjects.flatMap(project=>{
    const evidence=evidenceFor(project.id);
    if(!matchesPortfolioSearch(query,[project.title,project.summary,evidence?.role,evidence?.contribution,evidence?.process,evidence?.practice,evidence?.outcome,...project.sections.flatMap(sectionSearchParts)]))return [];
    // Show where a subject was found, and open that exact published passage.
    // Title searches keep the project's contribution overview as the entry point.
    const section=query.trim()&&!matchesPortfolioSearch(query,[project.title])
      ?project.sections.findIndex(section=>matchesPortfolioSearch(query,sectionSearchParts(section))):-1;
    return [{project,section}];
  });
  return <section className="portfolio-work-browser" aria-label="Work explorer"><h2 className="sr-only">Explore work</h2><label className="canvas-field"><span className="sr-only">Find a project</span><input ref={searchRef} type="search" maxLength={120} placeholder="Find a project or topic" value={query} onChange={e=>{onChange({...block,search:e.target.value.slice(0,120)});}}/></label>
    <p className="sr-only" role="status" aria-atomic="true">{filtered.length} {filtered.length===1?'project':'projects'}{query.trim()?' matching your search':''}.</p>
    <div className="canvas-project-list"><AnimatePresence initial={false} mode="popLayout">{filtered.map(({project,section})=><ProjectIndexItem key={project.id} project={project} section={section} onOpen={()=>onChange({...blankBlock('story'),projectIds:[project.id],...(section>=0?{layout:'project-evidence',focus:'evidence',section,expanded:true}:{})})}/>)}</AnimatePresence>{!filtered.length&&<div className="portfolio-empty-state"><p>No matching projects.</p><button type="button" className="portfolio-inline-action" onClick={()=>{onChange({...block,search:''});searchRef.current?.focus();}}>Clear search</button></div>}</div>
  </section>;
}

const ProjectIndexItem=forwardRef<HTMLButtonElement,{project:typeof publicProjects[number];section:number;onOpen:()=>void}>(function ProjectIndexItem({project,section,onOpen},ref){
  const present=useIsPresent();
  const reduced=useMotionPreference();
  const image=representativeProjectImage(project);
  const visualId=useProjectVisualId(project.id);
  return <motion.button ref={ref} type="button" layout={reduced?false:'position'} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}}
    transition={{layout:{duration:reduced?0:MOTION_DURATION.base,ease:MOTION_EASE_ENTER},opacity:{duration:reduced?0:present?MOTION_DURATION.fast:MOTION_DURATION.exit}}}
    aria-label={project.title} aria-hidden={!present} {...(!present?{inert:''}:{})} data-project-id={present?project.id:undefined} onClick={onOpen}>
    <motion.span className="canvas-project-list-visual" data-presentation={image.presentation} layout={visualId?"preserve-aspect":false} layoutId={visualId} transition={{duration:MOTION_DURATION.reveal,ease:MOTION_EASE_ENTER}}><img src={image.src} alt="" loading="lazy" decoding="async"/></motion.span>
    <span className="canvas-project-list-copy"><strong>{evidenceFor(project.id)?.title??project.title}</strong><span>{project.year}</span>{section>=0&&<small>{project.sections[section].heading}</small>}</span><ChevronRight size={18} aria-hidden="true"/>
  </motion.button>;
});

// Compatibility exports stay importable without loading unused utilities with
// the homepage. Live exploration never asks for these component kinds.
const LegacyPhotos=/* @__PURE__ */lazyPart(()=>import('./LegacyExplorationViews').then(module=>({default:module.PhotoLayouts})));
const LegacySession=/* @__PURE__ */lazyPart(()=>import('./LegacyExplorationViews').then(module=>({default:module.SessionSequence})));
export function PhotoLayouts(props:LayoutProps){return <Suspense fallback={<p role="status">Opening saved view…</p>}><LegacyPhotos {...props}/></Suspense>;}
export function SessionSequence(props:LayoutProps){return <Suspense fallback={<p role="status">Opening saved view…</p>}><LegacySession {...props}/></Suspense>;}
