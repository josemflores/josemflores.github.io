import { getCollection, type CollectionEntry } from 'astro:content';

export type Project = CollectionEntry<'projects'>;

/** All projects, in-progress and complete, newest first. */
export async function getProjects(): Promise<Project[]> {
  const all = await getCollection('projects');
  return all.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** Featured projects for the home page (manual `order` first, then newest). */
export async function getFeatured(limit = 4): Promise<Project[]> {
  const all = (await getProjects()).filter((p) => p.data.featured);
  return all
    .sort((a, b) => (a.data.order ?? 99) - (b.data.order ?? 99) || b.data.date.valueOf() - a.data.date.valueOf())
    .slice(0, limit);
}

export function formatMonth(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Stable datasheet-style part number, e.g. "JPF-003", ordered by date (oldest = 001). */
export function partNumbers(projects: Project[]): Map<string, string> {
  const oldestFirst = [...projects].sort((a, b) => a.data.date.valueOf() - b.data.date.valueOf() || a.id.localeCompare(b.id));
  return new Map(oldestFirst.map((p, i) => [p.id, `JPF-${String(i + 1).padStart(3, '0')}`]));
}
