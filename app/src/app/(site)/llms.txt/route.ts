import { buildLlmsTxt } from "../../../lib/llms";

// Built once at build time from data/catalogue/*.json, so each deploy (and so
// each data refresh) serves figures that match the catalogue.
export const dynamic = "force-static";

export function GET(): Response {
  return new Response(buildLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
