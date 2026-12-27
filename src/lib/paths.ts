/** Resolves an app-relative route or asset path against Vite's configured base URL. */
export function appUrl(routePath: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const cleanRoute = routePath.replace(/^\/+/, "");
  return `${cleanBase}${cleanRoute}`;
}
