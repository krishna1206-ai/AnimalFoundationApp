import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { ArticleCard } from '@/components/ArticleCard';
import { Section } from '@/components/Section';
import { spacing } from '@/constants/theme';
import { site } from '@/data/site';
import { fetchPosts, formatDate, type PostSummary } from '@/utils/posts';

/** "From the Foundation": posts written in the admin app. Hidden when there are none. */
export function FoundationPosts() {
  const [posts, setPosts] = useState<PostSummary[]>([]);

  // Reload whenever Home is opened, so newly published posts appear without an app update.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      fetchPosts()
        .then((p) => alive && setPosts(p))
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, []),
  );

  if (!posts.length) return null;

  return (
    <Section title="From the Foundation">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {posts.map((p) => (
          <ArticleCard
            key={p.id}
            width={260}
            article={{
              title: p.title,
              url: '',
              image: p.coverUrl ?? site.logo,
              author: 'World Animal Foundation',
              date: formatDate(p.createdAt),
            }}
            onPress={() => router.push({ pathname: '/post/[id]', params: { id: p.id } })}
          />
        ))}
      </ScrollView>
    </Section>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: spacing.lg, gap: spacing.md },
});
