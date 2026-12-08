import { TeamMemberCard } from "./team-member-card";
import type { TeamContent } from "../types";

export function TeamPage({ content }: { content: TeamContent }) {
  return (
    <main className="min-w-0 bg-background text-foreground">
      <section aria-labelledby="team-page-title" className="px-4 pb-14 pt-20 sm:px-6 md:px-10 md:pb-20 md:pt-24 xl:px-25">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
          <p className="font-primary text-sm font-semibold tracking-[1.5px] text-primary">{content.hero.eyebrow}</p>
          <h1 className="max-w-[900px] font-secondary text-4xl font-bold leading-[1.1] sm:text-5xl xl:text-[56px]" id="team-page-title">
            {content.hero.heading}
          </h1>
          <p className="max-w-[760px] font-secondary text-lg leading-[1.6] text-muted-foreground xl:text-[19px]">{content.hero.description}</p>
        </div>
      </section>

      <div className="border-t border-border bg-card px-4 pb-20 pt-10 sm:px-6 md:px-10 md:pb-24 md:pt-14 xl:px-25">
        <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-16">
          {content.sections.map((section) => (
            <section aria-labelledby={`${section.id}-title`} className="grid gap-8" key={section.id}>
              <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div className="grid gap-2">
                  <h2 className="font-secondary text-[30px] font-bold leading-[1.2] text-foreground" id={`${section.id}-title`}>
                    {section.title}
                  </h2>
                  <p className="font-secondary text-sm leading-[1.6] text-muted-foreground">{section.description}</p>
                </div>
                <p className="font-primary text-xs font-semibold tracking-[1.5px] text-primary">{section.members.length.toString().padStart(2, "0")} pessoas</p>
              </header>

              <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {section.members.map((member) => <TeamMemberCard key={member.id} member={member} />)}
              </div>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
