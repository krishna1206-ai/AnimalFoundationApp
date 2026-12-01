import { Platform } from 'react-native';

import { site } from '@/data/site';
import { parseHome, type HomeLists } from '@/utils/homeParse';

export { FALLBACK_HOME, type HomeLists } from '@/utils/homeParse';

/**
 * Load the live home lists from the website.
 * Phone: download the page directly. Web: browsers block that (CORS), so use our /api/home route.
 */
export async function fetchHome(): Promise<HomeLists> {
  if (Platform.OS === 'web') {
    const res = await fetch('/api/home');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }
  const res = await fetch(site.url + '/');
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const lists = parseHome(await res.text());
  if (!lists) throw new Error('Home page layout not recognised');
  return lists;
}
