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

/** Latest published posts written in the admin app. */
export async function fetchPosts(limit = 10): Promise<PostSummary[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('posts')
    .select('id,title,cover_url,created_at')
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({
    id: r.id as string,
    title: r.title as string,
    coverUrl: (r.cover_url as string | null) ?? undefined,
    createdAt: r.created_at as string,
  }));
}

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
