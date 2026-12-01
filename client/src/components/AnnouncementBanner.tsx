import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { openPage } from '@/utils/open';

interface Announcement {
  id: string;
  title: string;
  message: string;
  link_url: string | null;
  link_label: string | null;
}

/** Active announcements written in the admin app, shown at the top of Home. */
export function AnnouncementBanner() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [dismissed, setDismissed] = useState<string[]>([]);

  // Reload every time Home is opened, so new announcements appear without restarting the app.
  useFocusEffect(
    useCallback(() => {
      if (!supabase) return;
      let alive = true;
      supabase
        .from('announcements')
        .select('id,title,message,link_url,link_label')
        .eq('active', true)
        .order('created_at', { ascending: false })
        .limit(5)
        .then(({ data, error }) => {
          if (alive && !error && data) setItems(data as Announcement[]);
        });
      return () => {
        alive = false;
      };
    }, []),
  );

  const visible = items.filter((a) => !dismissed.includes(a.id));
  if (!visible.length) return null;

  return (
    <View style={styles.wrap}>
      {visible.map((a) => (
        <View key={a.id} style={styles.banner}>
          <View style={styles.icon}>
            <Ionicons name="megaphone" size={18} color={colors.white} />
          </View>
          <View style={styles.body}>
            <Text style={styles.title}>{a.title}</Text>
            {a.message ? <Text style={styles.message}>{a.message}</Text> : null}
            {a.link_url ? (
              <Pressable
                onPress={() => openPage(a.link_url!)}
                style={({ pressed }) => [styles.link, pressed && { opacity: 0.8 }]}
              >
                <Text style={styles.linkText}>{a.link_label || 'Learn more'}</Text>
                <Ionicons name="arrow-forward" size={14} color={colors.primaryDark} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => setDismissed((d) => [...d, a.id])}
            hitSlop={10}
            accessibilityLabel="Dismiss announcement"
            style={styles.close}
          >
            <Ionicons name="close" size={18} color={colors.white} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.sm },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  icon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  body: { flex: 1 },
  title: { color: colors.white, fontSize: 16, fontWeight: '800' },
  message: { color: '#E8F5E9', fontSize: 14, lineHeight: 20, marginTop: 4 },
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: spacing.sm,
  },
  linkText: { color: colors.primaryDark, fontWeight: '700', fontSize: 13 },
  close: { marginLeft: spacing.sm, padding: 2 },
});
