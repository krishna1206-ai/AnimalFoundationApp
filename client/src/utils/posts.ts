import { categoryTrail, withSubcategories } from '@/data/categories';
import { supabase } from '@/lib/supabase';
import { sanitizeHtml } from '@/utils/sanitize';

export interface PostSummary {
  id: string;
  title: string;
  coverUrl?: string;
  createdAt: string;
}

export interface PostFull extends PostSummary {
  html: string;
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/** One published post, with its description made safe to display. */
export async function fetchPost(id: string): Promise<PostFull | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('posts')
    .select('id,title,cover_url,content_html,created_at')
    .eq('id', id)
    .eq('published', true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: data.id as string,
    title: data.title as string,
    coverUrl: (data.cover_url as string | null) ?? undefined,
    createdAt: data.created_at as string,
    html: sanitizeHtml((data.content_html as string) ?? ''),
  };
}

/** Website category path of a URL, e.g. https://…/animals/mammals/ → "/animals/mammals/". */
export function categoryPath(url: string): string | null {
  try {
    let p = new URL(url).pathname;
    if (!p.endsWith('/')) p += '/';
    return /\/page\/\d+\/$/.test(p) ? null : p; // only on the first page of a category
  } catch {
    return null;
  }
}

/** Admin posts placed in a category or any of its sub-categories, shaped like the category's article list items. */
export async function fetchCategoryPosts(path: string): Promise<
  { title: string; url: string; image?: string; date: string; category: string; excerpt?: string }[]
> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('posts')
    .select('id,title,cover_url,content_html,category,created_at')
    .eq('published', true)
    .in('category', withSubcategories(path))
    .order('created_at', { ascending: false })
    .limit(20);
  if (error || !data) return [];
  return data.map((r) => {
    const text = String(r.content_html ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return {
      title: r.title as string,
      url: `post:${r.id}`,
      image: (r.cover_url as string | null) ?? undefined,
      date: formatDate(r.created_at as string),
      category: categoryTrail(r.category as string | null) ?? '',
      excerpt: text ? (text.length > 180 ? text.slice(0, 180) + '…' : text) : undefined,
    };
  });
}

/** Latest published admin "Recent" posts (no category) as Home cards; url "post:<id>" opens the post. */
export async function fetchRecentPosts(limit = 10): Promise<
  { title: string; url: string; image: string; author: string; date: string; createdAt: string }[]
> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('posts')
    .select('id,title,cover_url,created_at')
    .eq('published', true)
    .is('category', null)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map((r) => ({
    title: r.title as string,
    url: `post:${r.id}`,
    image: (r.cover_url as string | null) ?? '',
    author: 'World Animal Foundation',
    date: formatDate(r.created_at as string),
    createdAt: r.created_at as string,
  }));
}
