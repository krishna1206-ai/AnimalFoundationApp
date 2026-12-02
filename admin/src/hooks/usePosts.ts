import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

export interface Post {
  id: string;
  title: string;
  coverUrl?: string;
  contentHtml: string;
  category?: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Row {
  id: string;
  title: string;
  cover_url: string | null;
  content_html: string;
  category: string | null;
  published: boolean;
  created_at: string;
  updated_at: string;
}

const fromRow = (r: Row): Post => ({
  id: r.id,
  title: r.title,
  coverUrl: r.cover_url ?? undefined,
  contentHtml: r.content_html,
  category: r.category ?? undefined,
  published: r.published,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** 'category' = Explore category posts; 'recent' = Home "Most Recent" posts (no category). */
export type PostKind = 'category' | 'recent';

export type PostInput = Pick<Post, 'title' | 'coverUrl' | 'contentHtml' | 'category' | 'published'>;

// Demo mode keeps posts in memory so the screens can be tried without a backend.
let demoPosts: Post[] = [];

/** List posts of one kind (drafts included) for the admin. */
export function usePosts(kind: PostKind) {
  const ofKind = (p: Post) => (kind === 'recent' ? !p.category : !!p.category);
  const [posts, setPosts] = useState<Post[]>(supabase ? [] : demoPosts.filter(ofKind));
  const [loading, setLoading] = useState(!!supabase);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase) {
      setPosts(demoPosts.filter(ofKind));
      return;
    }
    setLoading(true);
    const base = supabase.from('posts').select('*');
    const { data, error: e } = await (kind === 'recent'
      ? base.is('category', null)
      : base.not('category', 'is', null)
    ).order('created_at', { ascending: false });
    if (e) setError(e.message);
    else {
      setError('');
      setPosts((data as Row[]).map(fromRow));
    }
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { posts, loading, error, refresh };
}

export async function getPost(id: string): Promise<Post | null> {
  if (!supabase) return demoPosts.find((p) => p.id === id) ?? null;
  const { data, error } = await supabase.from('posts').select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? fromRow(data as Row) : null;
}

/** Create (id = undefined) or update a post. Returns the saved post. */
export async function savePost(id: string | undefined, input: PostInput): Promise<Post> {
  const row = {
    title: input.title,
    cover_url: input.coverUrl || null,
    content_html: input.contentHtml,
    category: input.category || null,
    published: input.published,
    updated_at: new Date().toISOString(),
  };
  if (!supabase) {
    const now = new Date().toISOString();
    const existing = id ? demoPosts.find((p) => p.id === id) : undefined;
    const post: Post = {
      id: existing?.id ?? `demo-${Date.now()}`,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      ...input,
    };
    demoPosts = [post, ...demoPosts.filter((p) => p.id !== post.id)];
    return post;
  }
  const q = id
    ? supabase.from('posts').update(row).eq('id', id).select().single()
    : supabase.from('posts').insert(row).select().single();
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return fromRow(data as Row);
}

export async function deletePost(id: string): Promise<void> {
  if (!supabase) {
    demoPosts = demoPosts.filter((p) => p.id !== id);
    return;
  }
  const { error } = await supabase.from('posts').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
