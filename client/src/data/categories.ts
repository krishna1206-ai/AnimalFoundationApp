/**
 * Category tree from the website menu (A-Z Animals → Dogs → Dog Breeds …).
 * A category page shows admin posts from itself AND from all its sub-categories,
 * the same way the website lists sub-category articles under their parent.
 */
const CHILDREN: Record<string, string[]> = {
  '/animals/': [
    '/animals/invertebrates/',
    '/animals/mammals/',
    '/animals/reptiles/',
    '/birds/',
    '/fish/',
    '/dogs/',
    '/cats/',
  ],
  '/dogs/': [
    '/dogs/collars/',
    '/dogs/fences/',
    '/dogs/dog-training/',
    '/dogs/harness/',
    '/dogs/leashes/',
    '/dog-breeds/',
  ],
  '/cats/': ['/cats/litter/'],
};

/** The category itself plus every sub-category below it. */
export function withSubcategories(path: string): string[] {
  const out = new Set<string>([path]);
  const walk = (p: string) => {
    for (const c of CHILDREN[p] ?? []) {
      if (!out.has(c)) {
        out.add(c);
        walk(c);
      }
    }
  };
  walk(path);
  return [...out];
}
