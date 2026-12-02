import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { categoryLabel } from '@/constants/categories';
import { colors, radius, spacing } from '@/constants/theme';
import { usePosts, type PostKind } from '@/hooks/usePosts';
import { timeAgo } from '@/utils/format';

const TEXT: Record<PostKind, { button: string; hint: string; empty: string }> = {
  category: {
    button: 'New post',
    hint: "Published posts appear at the top of their category in the client app's Explore tab. Drafts are only visible here.",
    empty: 'No posts yet. Tap "New post" to write the first one.',
  },
  recent: {
    button: 'New recent post',
    hint: "Published posts appear in the client app's Home → Most Recent, newest first. Drafts are only visible here.",
    empty: 'No recent posts yet. Tap "New recent post" to write the first one.',
  },
};

/** List of admin posts of one kind: Explore category posts, or Home "Most Recent" posts. */
export function PostsList({ kind }: { kind: PostKind }) {
  const { posts, loading, error, refresh } = usePosts(kind);
  const text = TEXT[kind];

  // Reload when coming back from the editor.
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const open = (id: string) => router.push({ pathname: '/post/[id]', params: { id, kind } });

  return (
    <View style={styles.screen}>
      <FlatList
        data={posts}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View>
            <Pressable onPress={() => open('new')} style={({ pressed }) => [styles.newBtn, pressed && { opacity: 0.85 }]}>
              <Ionicons name="add" size={20} color={colors.white} />
              <Text style={styles.newText}>{text.button}</Text>
            </Pressable>
            <Text style={styles.hint}>{text.hint}</Text>
            {error ? (
              <Text style={styles.error}>
                Couldn't load posts: {error}
                {'\n'}Has supabase/posts.sql been run in Supabase?
              </Text>
            ) : null}
            {loading && !posts.length ? <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading && !error ? (
            <View style={styles.empty}>
              <Ionicons name={kind === 'recent' ? 'time-outline' : 'newspaper-outline'} size={44} color={colors.border} />
              <Text style={styles.emptyText}>{text.empty}</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => open(item.id)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.75 }]}>
            {item.coverUrl ? (
              <Image source={item.coverUrl} style={styles.thumb} contentFit="cover" />
            ) : (
              <View style={[styles.thumb, styles.noThumb]}>
                <Ionicons name="image-outline" size={22} color={colors.textMuted} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.category}>{kind === 'recent' ? 'Most Recent' : categoryLabel(item.category)}</Text>
              <Text style={styles.title} numberOfLines={2}>
                {item.title}
              </Text>
              <View style={styles.meta}>
                <View style={[styles.badge, item.published ? styles.badgeOn : styles.badgeOff]}>
                  <Text style={[styles.badgeText, { color: item.published ? colors.primaryDark : colors.textMuted }]}>
                    {item.published ? 'PUBLISHED' : 'DRAFT'}
                  </Text>
                </View>
                <Text style={styles.time}>Updated {timeAgo(item.updatedAt)}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 13,
  },
  newText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  hint: { fontSize: 13, color: colors.textMuted, marginVertical: spacing.md, lineHeight: 19 },
  error: { color: colors.danger, fontSize: 13, marginBottom: spacing.md },
  empty: { alignItems: 'center', marginTop: spacing.xl * 2 },
  emptyText: { color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  thumb: { width: 72, height: 72, borderRadius: radius.sm, backgroundColor: colors.primaryLight },
  noThumb: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  category: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.text, lineHeight: 20 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  badgeOn: { backgroundColor: colors.primaryLight },
  badgeOff: { backgroundColor: colors.background },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  time: { fontSize: 12, color: colors.textMuted },
});
