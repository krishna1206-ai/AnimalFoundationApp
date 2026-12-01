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

const LABELS: Record<string, string> = {
  '/animals/': 'A-Z Animals',
  '/animals/invertebrates/': 'Invertebrates',
  '/animals/mammals/': 'Mammals',
  '/animals/reptiles/': 'Reptiles',
  '/birds/': 'Birds',
  '/fish/': 'Fish',
  '/dogs/': 'Dogs',
  '/dogs/collars/': 'Dog Collars',
  '/dogs/fences/': 'Dog Fence',
  '/dogs/dog-training/': 'Dog Training',
  '/dogs/harness/': 'Dog Harness',
  '/dogs/leashes/': 'Dog Leashes',
  '/dog-breeds/': 'Dog Breeds',
  '/cats/': 'Cats',
  '/cats/litter/': 'Cat Litter',
  '/advocate/animal-abuse/': 'Animal Abuse',
  '/advocate/laws/': 'Animal Laws',
  '/advocate/animal-rights/': 'Animal Rights',
  '/advocate/animal-testing/': 'Animal Testing',
  '/how-to-help-animals/': 'How to Help',
  '/statistics/': 'Facts & Stats',
  '/campaign/': 'Our Campaigns',
};

/** Label shown above a post, like the website: the category and its parents, e.g. "Mammals · A-Z Animals". */
export function categoryTrail(path?: string | null): string | undefined {
  if (!path || !LABELS[path]) return undefined;
  const trail = [LABELS[path]];
  let current = path;
  for (let guard = 0; guard < 5; guard++) {
    const parent = Object.keys(CHILDREN).find((p) => CHILDREN[p].includes(current));
    if (!parent) break;
    trail.push(LABELS[parent]);
    current = parent;
  }
  return trail.join(' · ');
}
