import { Suspense } from "react";

import RouteLoading from "@/components/layout/route-loading";

import type { JSX } from "react";

import { HomepageBeta } from "@/features/homepage/components/homepage-beta";

export default function Page(): JSX.Element {
  return (
    <Suspense fallback={<RouteLoading />}>
      <HomepageBeta />
    </Suspense>
  );
}
