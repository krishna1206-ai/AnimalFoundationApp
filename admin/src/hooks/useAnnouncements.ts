import { useCallback, useEffect, useState } from 'react';

import { isBackendConfigured, supabase } from '@/lib/supabase';
import type { Announcement } from '@/types';

interface Row {
  id: string;
  title: string;
  message: string;
  link_url: string | null;
  link_label: string | null;
  active: boolean;
  created_at: string;
}

const fromRow = (r: Row): Announcement => ({
  id: r.id,
  title: r.title,
  message: r.message,
  linkUrl: r.link_url ?? undefined,
  linkLabel: r.link_label ?? undefined,
  active: r.active,
  createdAt: r.created_at,
});

export type AnnouncementInput = Pick<Announcement, 'title' | 'message' | 'linkUrl' | 'linkLabel' | 'active'>;

const toRow = (a: Partial<AnnouncementInput>) => ({
  ...(a.title !== undefined && { title: a.title }),
  ...(a.message !== undefined && { message: a.message }),
  ...(a.linkUrl !== undefined && { link_url: a.linkUrl || null }),
  ...(a.linkLabel !== undefined && { link_label: a.linkLabel || null }),
  ...(a.active !== undefined && { active: a.active }),
});

const DEMO: Announcement[] = [
  {
    id: 'demo-1',
    title: 'Adoption camp this Sunday',
    message: 'Meet dogs and cats looking for a home. 10am – 4pm at the city park.',
    active: true,
    createdAt: new Date().toISOString(),
  },
];

/** Load and manage announcements (Supabase `announcements` table; local sample data in demo mode). */
export function useAnnouncements() {
  const [items, setItems] = useState<Announcement[]>(isBackendConfigured ? [] : DEMO);
  const [loading, setLoading] = useState(isBackendConfigured);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error: e } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false });
    if (e) setError(e.message);
    else {
      setError('');
      setItems((data as Row[]).map(fromRow));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  /** Returns an error message, or null on success. */
  const create = async (input: AnnouncementInput): Promise<string | null> => {
    if (!supabase) {
      setItems((prev) => [
        { ...input, id: `demo-${Date.now()}`, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      return null;
    }
    const { data, error: e } = await supabase
      .from('announcements')
      .insert(toRow(input))
      .select()
      .single();
    if (e) return e.message;
    setItems((prev) => [fromRow(data as Row), ...prev]);
    return null;
  };

  const update = async (id: string, patch: Partial<AnnouncementInput>): Promise<string | null> => {
    setItems((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    if (!supabase) return null;
    const { error: e } = await supabase.from('announcements').update(toRow(patch)).eq('id', id);
    if (e) {
      refresh();
      return e.message;
    }
    return null;
  };

  const remove = async (id: string): Promise<string | null> => {
    setItems((prev) => prev.filter((a) => a.id !== id));
    if (!supabase) return null;
    const { error: e } = await supabase.from('announcements').delete().eq('id', id);
    if (e) {
      refresh();
      return e.message;
    }
    return null;
  };

  return { items, loading, error, refresh, create, update, remove };
}
