import { roboticsProjects } from "../data/roboticsProjects.js";
import { routes } from "../../lib/paths.js";
import { MediaFigure } from "../components/Media.jsx";
import { PipelineDiagram } from "../components/PipelineDiagram.jsx";
import { Disclosure } from "../components/Disclosure.jsx";
import { Reveal } from "../components/Reveal.jsx";
import { useViewMode } from "../hooks/useViewMode.js";
import {
  BulletList,
  Capabilities,
  ChallengeList,
  KeyResults,
  RepoLink,
  ResultsTable,
  StackChips,
  TechSectionBody,
} from "../components/ProjectParts.jsx";
import { buttonCls } from "../components/styles.js";

export const SectionHeading = ({ id, eyebrow, title, children }) => (
  <div className="max-w-3xl">
    <p className="r-label text-accent">{eyebrow}</p>
    <h2 id={id} className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
      {title}
    </h2>
    {children && <p className="mt-4 text-base leading-relaxed text-muted">{children}</p>}
  </div>
);

function ProjectShowcase({ project, index }) {
  const { mode } = useViewMode();
  const caseStudyHref = routes.roboticsProject(project.slug);
  // Supporting media on the homepage: two items after the hero media.
  const supporting = project.gallery.filter((k) => k !== project.heroMedia).slice(0, 2);

  return (
    <article
      id={project.slug}
      aria-labelledby={`${project.slug}-title`}
      className="scroll-mt-24 border-t border-line pt-14 first:border-t-0 first:pt-0"
    >
      <Reveal>
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <span className="font-mono text-sm text-subtle">{String(index + 1).padStart(2, "0")}</span>
          <h3 id={`${project.slug}-title`} className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
            {project.title}
          </h3>
          <span className="text-base text-muted sm:text-lg">{project.subtitle}</span>
        </div>
        <p className="mt-2 font-mono text-xs text-amber">{project.scope}</p>
      </Reveal>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
        <Reveal>
          <MediaFigure media={project.heroMedia} />
        </Reveal>

        <Reveal className="flex flex-col" delay={80}>
          <p className="text-[0.98rem] leading-relaxed text-fg">
            {mode === "engineer" ? project.description : project.plainSummary}
          </p>
          {mode === "engineer" && (
            <p className="mt-3 text-sm leading-relaxed text-muted">{project.plainSummary}</p>
          )}
          <StackChips stack={project.stack} className="mt-5" />
          <KeyResults project={project} className="mt-6" />
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={caseStudyHref} className={buttonCls.primary}>
              Read the case study <span aria-hidden="true">→</span>
            </a>
            <RepoLink project={project} className={buttonCls.secondary} />
          </div>
        </Reveal>
      </div>

      <Reveal className="mt-10 rounded-2xl border border-line bg-surface p-4 sm:p-6">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-base font-semibold text-fg">{project.architecture.title}</h4>
          <span className="font-mono text-xs text-subtle">select a stage for details</span>
        </div>
        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-muted">{project.architecture.description}</p>
        <PipelineDiagram architecture={project.architecture} />
      </Reveal>

      <Reveal className="mt-8">
        <h4 className="mb-3 text-base font-semibold text-fg">Implemented capabilities</h4>
        <Capabilities items={project.capabilities} />
      </Reveal>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <div>
          <h4 className="mb-3 r-label text-subtle">Technical deep-dive</h4>
          <div className="space-y-2.5">
            {project.sections.map((s, i) => (
              <Disclosure key={s.id} title={`${i + 1}. ${s.title}`} headingLevel={5}>
                <TechSectionBody section={s} />
              </Disclosure>
            ))}
          </div>
        </div>
        <div>
          <h4 className="mb-3 r-label text-subtle">Evaluation</h4>
          <div className="space-y-2.5">
            <Disclosure title="Verified results" meta={project.results.source} headingLevel={5}>
              <ResultsTable results={project.results} />
            </Disclosure>
            <Disclosure title="Engineering challenges" headingLevel={5}>
              <ChallengeList challenges={project.challenges} />
            </Disclosure>
            <Disclosure title="Known limitations" headingLevel={5}>
              <BulletList items={project.limitations} tone="amber" />
            </Disclosure>
            <Disclosure title="Future improvements" headingLevel={5}>
              <BulletList items={project.future} />
            </Disclosure>
          </div>

          {supporting.length > 0 && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {supporting.map((k) => (
                <MediaFigure key={k} media={k} compact />
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export const Projects = () => (
  <section id="projects" aria-labelledby="projects-title" className="scroll-mt-20 py-20 sm:py-24">
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <SectionHeading id="projects-title" eyebrow="Featured robotics projects" title="Systems I've built and measured">
        Each project is built end to end and evaluated on held-out data, with its media, results and
        limitations taken directly from the source repository.
      </SectionHeading>
      <div className="mt-14 space-y-16">
        {roboticsProjects.map((p, i) => (
          <ProjectShowcase key={p.slug} project={p} index={i} />
        ))}
      </div>
    </div>
  </section>
);
