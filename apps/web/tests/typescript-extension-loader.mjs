export function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith(".") || /\.(?:[cm]?js|tsx?|json|node)$/.test(specifier)) {
    return nextResolve(specifier, context);
  }

  for (const candidate of [specifier, `${specifier}.ts`, `${specifier}.tsx`]) {
    try {
      return nextResolve(candidate, context);
    } catch (error) {
      if (error.code !== "ERR_MODULE_NOT_FOUND" && error.code !== "ERR_UNSUPPORTED_DIR_IMPORT") {
        throw error;
      }
    }
  }

  return nextResolve(`${specifier}/index.ts`, context);
}
