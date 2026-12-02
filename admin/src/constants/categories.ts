/**
 * Explore categories a post can be placed in. `path` is the website category path the
 * client app opens from Explore; posts with that category are shown at the top of it.
 * (Only categories that are article lists on the website.)
 */
export interface Category {
  label: string;
  path: string;
  group: string;
}

export const CATEGORIES: Category[] = [
  { group: 'A-Z Animals', label: 'A-Z Animals (all)', path: '/animals/' },
  { group: 'A-Z Animals', label: 'Invertebrates', path: '/animals/invertebrates/' },
  { group: 'A-Z Animals', label: 'Mammals', path: '/animals/mammals/' },
  { group: 'A-Z Animals', label: 'Reptiles', path: '/animals/reptiles/' },
  { group: 'A-Z Animals', label: 'Birds', path: '/birds/' },
  { group: 'A-Z Animals', label: 'Fish', path: '/fish/' },
  { group: 'Dogs', label: 'Dogs (all)', path: '/dogs/' },
  { group: 'Dogs', label: 'Dog Collars', path: '/dogs/collars/' },
  { group: 'Dogs', label: 'Dog Fence', path: '/dogs/fences/' },
  { group: 'Dogs', label: 'Dog Training', path: '/dogs/dog-training/' },
  { group: 'Dogs', label: 'Dog Harness', path: '/dogs/harness/' },
  { group: 'Dogs', label: 'Dog Leashes', path: '/dogs/leashes/' },
  { group: 'Dogs', label: 'Dog Breeds', path: '/dog-breeds/' },
  { group: 'Cats', label: 'Cats (all)', path: '/cats/' },
  { group: 'Cats', label: 'Cat Litter', path: '/cats/litter/' },
  { group: 'Animal Advocacy', label: 'Animal Abuse', path: '/advocate/animal-abuse/' },
  { group: 'Animal Advocacy', label: 'Animal Laws', path: '/advocate/laws/' },
  { group: 'Animal Advocacy', label: 'Animal Rights', path: '/advocate/animal-rights/' },
  { group: 'Animal Advocacy', label: 'Animal Testing', path: '/advocate/animal-testing/' },
  { group: 'Animal Advocacy', label: 'How to Help', path: '/how-to-help-animals/' },
  { group: 'More', label: 'Facts & Stats', path: '/statistics/' },
  { group: 'More', label: 'Our Campaigns', path: '/campaign/' },
];

export const categoryLabel = (path?: string) =>
  CATEGORIES.find((c) => c.path === path)?.label ?? 'Most Recent (Home)';
