import Link from "next/link";

import { EpisodeNavigationStatus } from "./episode-navigation-status";

import { buildEpisodesUrl } from "../episode-list-query";
import type { EpisodeCategory, EpisodeListActiveQuery } from "../types";

const filterLinkClass =
  "inline-flex h-10 items-center rounded-pill focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

const activeFilterLabelClass =
  "inline-flex h-8 items-center rounded-pill bg-background px-3 font-secondary text-sm font-medium leading-5 text-foreground shadow-pencil-subtle";

const inactiveFilterLabelClass =
  "inline-flex h-8 items-center rounded-pill px-3 font-secondary text-sm font-medium leading-5 text-muted-foreground hover:text-foreground";

export function EpisodeCategoryFilters({ activeQuery, categories }: { activeQuery: EpisodeListActiveQuery; categories: readonly EpisodeCategory[] }) {
  const retainedQuery = {
    ...(activeQuery.guestId === undefined ? {} : { guestId: activeQuery.guestId }),
    ...(activeQuery.q === undefined ? {} : { q: activeQuery.q }),
    ...(activeQuery.sort === undefined ? {} : { sort: activeQuery.sort })
  };
  const allHref = buildEpisodesUrl(retainedQuery);

  return (
    <nav aria-label="Filtrar episódios por categoria" className="overflow-x-auto pb-1">
      <ul className="flex min-w-max gap-2.5">
        <li>
          <Link
            aria-current={activeQuery.category === undefined ? "page" : undefined}
            className={filterLinkClass}
            href={allHref}
          >
            <span className={activeQuery.category === undefined ? activeFilterLabelClass : inactiveFilterLabelClass}>Todos</span>
            <EpisodeNavigationStatus />
          </Link>
        </li>
        {categories.map((category) => {
          const selected = activeQuery.category === category.key;
          return (
            <li key={category.key}>
              <Link
                aria-current={selected ? "page" : undefined}
                className={filterLinkClass}
                href={buildEpisodesUrl({ ...retainedQuery, category: category.key })}
              >
                <span className={selected ? activeFilterLabelClass : inactiveFilterLabelClass}>{category.label}</span>
                <EpisodeNavigationStatus />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
