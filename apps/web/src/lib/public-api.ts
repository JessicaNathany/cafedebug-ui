import "server-only";

import { createPublicApiClient } from "@cafedebug/api-client";

import { env } from "./env";

export const publicApi = createPublicApiClient({ baseUrl: env.WEB_API_BASE_URL });
