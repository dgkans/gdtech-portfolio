import { FaGithub } from "react-icons/fa";
import { RoboticsShell } from "./components/RoboticsShell.jsx";
import { getProject, roboticsProjects } from "./data/roboticsProjects.js";
import { routes } from "../lib/paths.js";
import { MediaFigure } from "./components/Media.jsx";
import { PipelineDiagram } from "./components/PipelineDiagram.jsx";
import { Disclosure } from "./components/Disclosure.jsx";
import { ViewModeToggle } from "./components/viewMode.jsx";
import {
  BulletList,
  Capabilities,
  ChallengeList,
  KeyResults,
  RepoLink,
  ResultsTable,
  StackChips,
  TechSectionBody,
} from "./components/ProjectParts.jsx";
import { buttonCls } from "./components/styles.js";

const TOC = [
  ["overview", "Overview"],
  ["problem", "Problem"],
  ["objectives", "Objectives"],
  ["architecture", "Architecture"],
  ["algorithms", "Algorithms"],
  ["decisions", "Decisions & trade-offs"],
  ["challenges", "Engineering challenges"],
  ["testing", "Testing & evaluation"],
  ["visuals", "Visual demonstrations"],
  ["results", "Results"],
  ["limitations", "Limitations"],
  ["future", "Future improvements"],
  ["source", "Source code"],
];

function Block({ id, title, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 border-t border-line pt-10">
      <h2 id={`${id}-h`} className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-32 sm:px-6">
      <h1 className="text-3xl font-semibold text-fg">Case study not found</h1>
      <p className="mt-3 text-muted">This project page doesn't exist (yet).</p>
      <a href={`${routes.robotics}#projects`} className={`${buttonCls.primary} mt-6`}>
        ← Back to robotics projects
      </a>
    </div>
  );
}

function CaseStudy({ project: p }) {
  const testing = p.sections.find((s) => s.id === p.caseStudy.testingSection);
  const others = roboticsProjects.filter((x) => x.slug !== p.slug);

  return (
    <article className="relative">
      <div aria-hidden="true" className="r-grid-bg pointer-events-none absolute inset-x-0 top-0 h-[36rem]" />

      <header className="relative mx-auto max-w-6xl px-4 pb-10 pt-28 sm:px-6 sm:pt-32">
        <nav aria-label="Breadcrumb" className="font-mono text-xs text-subtle">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <a href={routes.robotics} className="r-focus rounded hover:text-fg">Robotics</a>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <a href={`${routes.robotics}#projects`} className="r-focus rounded hover:text-fg">Projects</a>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-fg">{p.title}</li>
          </ol>
        </nav>
        <p className="r-label mt-6 text-accent">Case study</p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-fg sm:text-5xl">{p.title}</h1>
        <p className="mt-2 text-lg text-muted sm:text-xl">{p.subtitle}</p>
        <p className="mt-3 font-mono text-xs text-amber">{p.scope}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <RepoLink project={p} className={buttonCls.primary} label="View source on GitHub" />
          <a href={`${routes.robotics}#${p.slug}`} className={buttonCls.secondary}>
            ← All robotics projects
          </a>
        </div>
        <ViewModeToggle className="mt-6" />
      </header>

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <MediaFigure media={p.heroMedia} priority />
          <div className="space-y-5">
            <div>
              <h2 className="r-label mb-2 text-subtle">At a glance</h2>
              <KeyResults project={p} />
            </div>
            <div>
              <h2 className="r-label mb-2 text-subtle">Stack</h2>
              <StackChips stack={p.stack} />
            </div>
            <p className="font-mono text-xs text-subtle">License: {p.license}</p>
          </div>
        </div>
      </div>

      <div className="relative mx-auto mt-14 grid max-w-6xl gap-10 px-4 pb-24 sm:px-6 lg:grid-cols-[13rem_1fr]">
        <nav aria-label="On this page" className="hidden lg:block">
          <div className="sticky top-24">
            <p className="r-label mb-3 text-subtle">On this page</p>
            <ol className="space-y-1.5 border-l border-line">
              {TOC.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="r-focus -ml-px block border-l border-transparent pl-3 text-sm text-muted transition hover:border-accent hover:text-fg">
                    {label}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="min-w-0 max-w-3xl space-y-10">
          <Block id="overview" title="Overview">
            <p className="text-base leading-relaxed text-fg">{p.plainSummary}</p>
            <p className="mt-3 text-sm leading-relaxed text-muted">{p.description}</p>
            {p.facts && (
              <dl className="mt-5 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
                {p.facts.map((f) => (
                  <div key={f.label} className="bg-surface px-4 py-3">
                    <dt className="r-label text-[0.62rem] text-subtle">{f.label}</dt>
                    <dd className="mt-1 text-sm text-fg">{f.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </Block>

          <Block id="problem" title="Problem statement">
            <p className="text-sm leading-relaxed text-muted sm:text-base">{p.caseStudy.problem}</p>
          </Block>

          <Block id="objectives" title="Engineering objectives">
            <BulletList items={p.caseStudy.objectives} />
          </Block>

          <Block id="architecture" title="Technical architecture">
            <p className="mb-5 text-sm leading-relaxed text-muted">{p.architecture.description}</p>
            <div className="rounded-2xl border border-line bg-surface p-3 sm:p-5">
              <PipelineDiagram architecture={p.architecture} />
            </div>
          </Block>

          <Block id="algorithms" title="Algorithms implemented">
            <Capabilities items={p.capabilities} />
            <div className="mt-6 space-y-2.5">
              {p.sections.map((s, i) => (
                <Disclosure key={s.id} title={`${i + 1}. ${s.title}`} defaultOpen={i === 0}>
                  <TechSectionBody section={s} />
                </Disclosure>
              ))}
            </div>
          </Block>

          <Block id="decisions" title="Implementation decisions & trade-offs">
            <ul className="space-y-3">
              {p.caseStudy.decisions.map((d) => (
                <li key={d.decision} className="rounded-lg border border-line bg-surface p-4">
                  <p className="text-sm font-semibold text-fg">{d.decision}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{d.why}</p>
                </li>
              ))}
            </ul>
            <div className="mt-5 overflow-x-auto rounded-lg border border-line">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <thead>
                  <tr className="bg-surface-2 text-xs text-subtle">
                    <th scope="col" className="px-3 py-2 font-medium">Choice</th>
                    <th scope="col" className="px-3 py-2 font-medium">Trade-off</th>
                  </tr>
                </thead>
                <tbody>
                  {p.caseStudy.tradeoffs.map((t) => (
                    <tr key={t.choice} className="border-t border-line align-top">
                      <th scope="row" className="px-3 py-2 font-medium text-fg">{t.choice}</th>
                      <td className="px-3 py-2 text-muted">{t.tradeoff}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Block>

          <Block id="challenges" title="Engineering challenges">
            <ChallengeList challenges={p.challenges} />
          </Block>

          <Block id="testing" title="Testing & evaluation">
            {testing && <TechSectionBody section={testing} />}
          </Block>

          <Block id="visuals" title="Visual demonstrations">
            <div className="grid gap-5 sm:grid-cols-2">
              {p.gallery.map((k, i) => (
                <MediaFigure key={k} media={k} className={i === 0 ? "sm:col-span-2" : ""} autoPlay={i === 0} />
              ))}
            </div>
          </Block>

          <Block id="results" title="Results">
            <ResultsTable results={p.results} />
          </Block>

          <Block id="limitations" title="Known limitations">
            <BulletList items={p.limitations} tone="amber" />
          </Block>

          <Block id="future" title="Future improvements">
            <BulletList items={p.future} />
          </Block>

          <Block id="source" title="Source code">
            {p.repo ? (
              <a
                href={p.repo}
                target="_blank"
                rel="noopener noreferrer"
                className="r-focus flex items-center gap-3 rounded-xl border border-line bg-surface p-4 transition hover:border-accent/50"
              >
                <FaGithub aria-hidden className="h-5 w-5 text-muted" />
                <span className="font-mono text-sm text-fg">{p.repo.replace("https://", "")}</span>
                <span aria-hidden="true" className="ml-auto text-accent">↗</span>
              </a>
            ) : (
              <p className="text-sm text-muted">The source repository for this project is not public yet.</p>
            )}
          </Block>

          {others.length > 0 && (
            <nav aria-label="More projects" className="border-t border-line pt-10">
              <p className="r-label text-subtle">Next case study</p>
              {others.map((o) => (
                <a
                  key={o.slug}
                  href={routes.roboticsProject(o.slug)}
                  className="r-focus mt-3 block rounded-xl border border-line bg-surface p-5 transition hover:border-accent/50"
                >
                  <span className="text-lg font-semibold text-fg">{o.title} →</span>
                  <span className="mt-1 block text-sm text-muted">{o.subtitle}</span>
                </a>
              ))}
            </nav>
          )}
        </div>
      </div>
    </article>
  );
}

export default function CaseStudyApp({ slug }) {
  const project = getProject(slug);
  return <RoboticsShell onHome={false}>{project ? <CaseStudy project={project} /> : <NotFound />}</RoboticsShell>;
}
