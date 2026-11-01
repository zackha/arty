import { marked } from "marked";

// A GitHub release's notes as HTML
export const releaseHtml = (body?: string | null) => marked.parse(body || "", { breaks: true, gfm: true }) as string;
