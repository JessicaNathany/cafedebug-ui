import { Globe } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import type { TeamMember, TeamSocialPlatform } from "../types";

function TeamSocialIcon({ platform }: { platform: TeamSocialPlatform }) {
  if (platform === "github") {
    return (
      <svg aria-hidden viewBox="0 0 16 16">
        <path d="M8 0C3.6 0 0 3.7 0 8.2c0 3.6 2.3 6.6 5.5 7.7.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.1-.9-1.1-.7-.5.1-.5.1-.5.8.1 1.2.9 1.2.9.7 1.2 1.8.9 2.3.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.2-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8.6-.2 1.3-.3 2-.3s1.4.1 2 .3c1.5-1 2.2-.8 2.2-.8.5 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.2 0 3.1-1.9 3.8-3.6 4 .3.2.5.7.5 1.4v2.1c0 .2.1.5.5.4A8.2 8.2 0 0 0 16 8.2C16 3.7 12.4 0 8 0Z" />
      </svg>
    );
  }

  if (platform === "linkedin") {
    return (
      <svg aria-hidden viewBox="0 0 16 16">
        <path d="M3.6 5.3H.5V16h3.1V5.3ZM2 0C.9 0 .2.7.2 1.7c0 1 .7 1.7 1.8 1.7s1.8-.7 1.8-1.7C3.8.7 3.1 0 2 0Zm13.9 9.9c0-3.3-1.8-4.9-4.1-4.9-1.9 0-2.7 1-3.2 1.8V5.3h-3V16h3.1v-6c0-.3 0-.6.1-.9.2-.6.8-1.2 1.7-1.2 1.2 0 1.7.9 1.7 2.3V16h3.1V9.9Z" />
      </svg>
    );
  }

  return <Globe aria-hidden size={15} />;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

export function TeamMemberCard({ member }: { member: TeamMember }) {
  const avatarUrl = member.avatarUrl?.trim();

  return (
    <article className="flex min-h-[364px] flex-col rounded-m border border-border bg-card p-7 text-card-foreground shadow-pencil-subtle">
      {avatarUrl ? (
        <Image
          alt={`Foto de ${member.name}`}
          className="mx-auto size-23 rounded-full object-cover"
          height={92}
          sizes="92px"
          src={avatarUrl}
          width={92}
        />
      ) : (
        <div className="mx-auto inline-flex size-23 items-center justify-center rounded-full bg-secondary font-primary text-2xl font-semibold text-foreground">
          {getInitials(member.name)}
        </div>
      )}
      <div className="mt-5 grid gap-2 text-center">
        <h3 className="font-secondary text-xl font-bold leading-[1.2] text-foreground">{member.name}</h3>
        <p className="font-primary text-xs font-semibold tracking-[1.5px] text-primary">{member.role.toUpperCase()}</p>
        <p className="font-secondary text-sm leading-[1.6] text-muted-foreground">{member.bio}</p>
      </div>
      <ul className="mt-6 flex items-center justify-center gap-2">
        {member.socials.map((social) => {
          return (
            <li key={social.url}>
              <Link
                aria-label={social.label}
                className="inline-flex size-8.5 items-center justify-center rounded-pill bg-secondary text-muted-foreground transition-colors hover:text-secondary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:size-4 [&_svg]:fill-current"
                href={social.url}
                rel="noopener noreferrer"
                target="_blank"
              >
                <TeamSocialIcon platform={social.platform} />
              </Link>
            </li>
          );
        })}
      </ul>
    </article>
  );
}
