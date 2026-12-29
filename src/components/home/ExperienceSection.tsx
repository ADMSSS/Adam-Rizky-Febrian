import type { ExperienceDTO } from '@/lib/types';

interface ExperienceSectionProps {
  readonly experiences: readonly ExperienceDTO[];
}

export function ExperienceSection({ experiences }: ExperienceSectionProps) {
  return (
    <section
      id="experience"
      className="mx-auto w-full max-w-7xl px-6 py-24 sm:px-10 lg:px-14"
    >
      <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-12">
        <div className="md:col-span-5">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-gold">
            Experience
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-pure sm:text-5xl">
            Selected Roles &amp; Collaborations
          </h2>
        </div>
        <div className="flex items-end md:col-span-7">
          <p className="max-w-xl text-sm leading-relaxed text-slate-muted sm:text-base">
            Focused on shipping working products, prototypes, and visual tools with clear technical ownership.
          </p>
        </div>
      </div>

      {experiences.length === 0 ? (
        <div className="rounded-xl border border-slate-border bg-obsidian-base/75 p-8 font-mono text-sm text-slate-muted">
          No experience entries published yet. Add roles inside `/admin/content`.
        </div>
      ) : (
        <ol className="relative border-l border-slate-border pl-6 sm:pl-10">
          {experiences.map((item) => (
            <li
              key={item.id}
              className="relative border-b border-slate-border/70 py-8 last:border-b-0"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[29px] top-10 h-2.5 w-2.5 rounded-full border border-gold bg-obsidian sm:-left-[45px]"
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-3">
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-gold">
                    {item.period}
                  </span>
                </div>
                <div className="space-y-1.5 md:col-span-4">
                  <h3 className="font-display text-xl font-bold text-pure">
                    {item.role}
                  </h3>
                  <p className="font-mono text-xs text-slate-muted">
                    {item.organization}
                  </p>
                </div>
                <div className="md:col-span-5">
                  <p className="text-sm leading-relaxed text-crisp/85">
                    {item.summary}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
