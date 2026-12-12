import { CommandCenterPage } from "./command-center-page";

/**
 * Homepage entry. Rendered on the server (SSR) so the full page content is in
 * the initial HTML — search engines and AI crawlers that don't run JavaScript
 * read the real copy instead of a loading placeholder. The interactive parts
 * hydrate on the client as before (all browser-only code lives in useEffect).
 */
export function CommandCenterEntry() {
  return <CommandCenterPage />;
}
