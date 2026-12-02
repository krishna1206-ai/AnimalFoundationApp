import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import RichEditor from '@/components/RichEditor';
import { CATEGORIES, categoryLabel } from '@/constants/categories';
import { colors, radius, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { deletePost, getPost, savePost } from '@/hooks/usePosts';
import { pickAndUploadImage } from '@/lib/uploadImage';

function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}

function confirmDelete(onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm('Delete this post permanently?')) onYes();
    return;
  }
  Alert.alert('Delete post', 'This post will be removed permanently.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);
}

export default function PostEditorScreen() {
  const { id, kind } = useLocalSearchParams<{ id: string; kind?: string }>();
  const isNew = id === 'new';
  // 'recent' posts go to the client's Home → Most Recent and have no category.
  const isRecent = kind === 'recent';
  const { isLoggedIn, ready } = useApp();

  const [postId, setPostId] = useState<string | undefined>(isNew ? undefined : id);
  const [loaded, setLoaded] = useState(isNew);
  const [title, setTitle] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | undefined>();
  const [category, setCategory] = useState<string | undefined>();
  const [pickingCategory, setPickingCategory] = useState(false);
  const [published, setPublished] = useState(false);
  const [initialHtml, setInitialHtml] = useState('');
  const html = useRef('');
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isNew) return;
    getPost(id)
      .then((p) => {
        if (!p) {
          setError('This post no longer exists.');
          return;
        }
        setTitle(p.title);
        setCoverUrl(p.coverUrl);
        setCategory(p.category);
        setPublished(p.published);
        setInitialHtml(p.contentHtml);
        html.current = p.contentHtml;
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, [id, isNew]);

  if (ready && !isLoggedIn) return <Redirect href="/login" />;

  const chooseCover = async () => {
    setUploadingCover(true);
    setError('');
    try {
      const url = await pickAndUploadImage();
      if (url) setCoverUrl(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setUploadingCover(false);
    }
  };

  const save = async (publish?: boolean) => {
    const t = title.trim();
    if (!t) return setError('Please add a title.');
    if (!isRecent && !category) return setError('Please choose a category (where the post appears in Explore).');
    const isPublished = publish ?? published;
    setSaving(true);
    setError('');
    try {
      const saved = await savePost(postId, {
        title: t,
        coverUrl,
        category: isRecent ? undefined : category,
        contentHtml: html.current,
        published: isPublished,
      });
      setPostId(saved.id);
      setPublished(saved.published);
      notify('Saved', saved.published ? 'Post is published and visible in the client app.' : 'Draft saved.');
      if (isNew) router.setParams({ id: saved.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Stack.Screen
        options={{
          title: `${isNew && !postId ? 'New' : 'Edit'} ${isRecent ? 'recent post' : 'post'}`,
        }}
      />

      {!loaded ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.xl }} />
      ) : (
        <>
          <Text style={styles.label}>
            Title <Text style={{ color: colors.danger }}>*</Text>
          </Text>
          <TextInput
            style={styles.titleInput}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Black Panther: Facts, Habitat & Diet"
            placeholderTextColor={colors.textMuted}
            maxLength={200}
          />

          {isRecent ? (
            <View style={styles.recentNote}>
              <Ionicons name="time" size={18} color={colors.primaryDark} />
              <Text style={styles.recentNoteText}>This post appears in the client app's Home → Most Recent.</Text>
            </View>
          ) : (
            <>
              <Text style={styles.label}>
                Category <Text style={{ color: colors.danger }}>*</Text>
              </Text>
              <Text style={styles.hint}>The post appears at the top of this category in the client app's Explore tab.</Text>
              <Pressable
                onPress={() => setPickingCategory((v) => !v)}
                style={[styles.select, pickingCategory && { borderColor: colors.primary }]}
              >
                <Text style={[styles.selectText, !category && { color: colors.textMuted }]}>
                  {category ? categoryLabel(category) : 'Choose a category…'}
                </Text>
                <Ionicons name={pickingCategory ? 'chevron-up' : 'chevron-down'} size={18} color={colors.primary} />
              </Pressable>
              {pickingCategory ? (
                <View style={styles.options}>
                  {CATEGORIES.map((c, i) => (
                    <View key={c.path}>
                      {i === 0 || CATEGORIES[i - 1].group !== c.group ? (
                        <Text style={styles.group}>{c.group}</Text>
                      ) : null}
                      <Pressable
                        onPress={() => {
                          setCategory(c.path);
                          setPickingCategory(false);
                        }}
                        style={({ pressed }) => [
                          styles.option,
                          category === c.path && styles.optionActive,
                          pressed && { opacity: 0.7 },
                        ]}
                      >
                        <Text
                          style={[styles.optionText, category === c.path && { color: colors.primaryDark, fontWeight: '700' }]}
                        >
                          {c.label}
                        </Text>
                        {category === c.path ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                      </Pressable>
                    </View>
                  ))}
                </View>
              ) : null}
            </>
          )}

          <Text style={styles.label}>Cover image</Text>
          {coverUrl ? (
            <View>
              <Image source={coverUrl} style={styles.cover} contentFit="cover" />
              <View style={styles.coverActions}>
                <Pressable onPress={chooseCover} style={styles.smallBtn}>
                  <Ionicons name="swap-horizontal" size={16} color={colors.primary} />
                  <Text style={styles.smallBtnText}>Change</Text>
                </Pressable>
                <Pressable onPress={() => setCoverUrl(undefined)} style={styles.smallBtn}>
                  <Ionicons name="close" size={16} color={colors.danger} />
                  <Text style={[styles.smallBtnText, { color: colors.danger }]}>Remove</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable onPress={chooseCover} disabled={uploadingCover} style={styles.coverEmpty}>
              {uploadingCover ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <Ionicons name="image-outline" size={30} color={colors.primary} />
                  <Text style={styles.coverEmptyText}>Choose cover image</Text>
                  <Text style={styles.coverHint}>JPG, PNG or WEBP · max 5 MB</Text>
                </>
              )}
            </Pressable>
          )}

          <Text style={styles.label}>Description</Text>
          <Text style={styles.hint}>
            Use the toolbar for headings, colours, lists and links. Click 🖼 Image to place a picture where your cursor is.
          </Text>
          <View style={styles.editorBox}>
            <RichEditor
              key={postId ?? 'new'}
              initialHtml={initialHtml}
              onChange={async (h) => {
                html.current = h;
              }}
              pickImage={pickAndUploadImage}
              dom={{ style: { height: 560 }, scrollEnabled: true }}
            />
          </View>

          <View style={styles.publishRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.publishLabel}>Published</Text>
              <Text style={styles.hint}>When on, the post is visible in the client app.</Text>
            </View>
            <Switch value={published} onValueChange={setPublished} trackColor={{ true: colors.primary }} />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={() => save()}
            disabled={saving}
            style={({ pressed }) => [styles.saveBtn, (pressed || saving) && { opacity: 0.85 }]}
          >
            {saving ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.saveText}>{published ? 'Save & publish' : 'Save draft'}</Text>
            )}
          </Pressable>

          {postId ? (
            <Pressable
              onPress={() =>
                confirmDelete(async () => {
                  try {
                    await deletePost(postId);
                    router.back();
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Could not delete.');
                  }
                })
              }
              style={styles.deleteBtn}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
              <Text style={styles.deleteText}>Delete post</Text>
            </Pressable>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xl * 3, width: '100%', maxWidth: 900, alignSelf: 'center' },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginTop: spacing.lg, marginBottom: 6 },
  hint: { fontSize: 12, color: colors.textMuted, marginBottom: spacing.sm, lineHeight: 17 },
  titleInput: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  recentNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  recentNoteText: { color: colors.primaryDark, fontWeight: '600', flex: 1 },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  selectText: { fontSize: 15, color: colors.text, fontWeight: '600' },
  options: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    marginTop: 4,
    paddingVertical: 4,
  },
  group: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: 2,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  optionActive: { backgroundColor: colors.primaryLight },
  optionText: { fontSize: 15, color: colors.text },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.md, backgroundColor: colors.primaryLight },
  coverActions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
  coverEmpty: {
    height: 160,
    borderRadius: radius.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverEmptyText: { color: colors.primary, fontWeight: '700', marginTop: 6 },
  coverHint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  smallBtnText: { color: colors.primary, fontWeight: '600' },
  editorBox: { height: 560 },
  publishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  publishLabel: { fontSize: 15, fontWeight: '700', color: colors.text },
  error: { color: colors.danger, marginTop: spacing.md, fontSize: 13 },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  saveText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    paddingVertical: 12,
  },
  deleteText: { color: colors.danger, fontWeight: '600' },
});
