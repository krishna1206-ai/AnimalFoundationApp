import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { ArticleView } from '@/components/ArticleView';
import { colors, radius, spacing } from '@/constants/theme';
import { openPage } from '@/utils/open';
import { fetchPost, formatDate, type PostFull } from '@/utils/posts';

/** A post written in the admin app, shown like a website article (title, cover, rich description). */
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [post, setPost] = useState<PostFull | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');

  const load = useCallback(() => {
    setState('loading');
    fetchPost(id)
      .then((p) => {
        setPost(p);
        setState(p ? 'ready' : 'missing');
      })
      .catch(() => setState('error'));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: post?.title ?? 'Loading…',
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.text, fontSize: 16 },
          headerBackTitle: 'Back',
        }}
      />
      {state === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : state !== 'ready' || !post ? (
        <View style={styles.center}>
          <Ionicons
            name={state === 'missing' ? 'document-outline' : 'cloud-offline-outline'}
            size={42}
            color={colors.textMuted}
          />
          <Text style={styles.msg}>
            {state === 'missing' ? 'This post is no longer available.' : "Couldn't load this post."}
          </Text>
          {state === 'error' ? (
            <Pressable onPress={load} style={styles.btn}>
              <Text style={styles.btnText}>Try again</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <ArticleView
          page={{
            kind: 'article',
            title: post.title,
            image: post.coverUrl,
            html: `<p class="post-date">${formatDate(post.createdAt)} · World Animal Foundation</p>${post.html}`,
          }}
          onLink={openPage}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  msg: { color: colors.textMuted, marginTop: spacing.md, fontSize: 15, textAlign: 'center' },
  btn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: 12,
    marginTop: spacing.lg,
  },
  btnText: { color: colors.white, fontWeight: '700' },
});
