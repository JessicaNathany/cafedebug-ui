import { registerHooks } from "node:module";
import { resolve } from "./typescript-extension-loader.mjs";

registerHooks({ resolve });
