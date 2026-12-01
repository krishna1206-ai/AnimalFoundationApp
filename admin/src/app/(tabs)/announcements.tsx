import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, radius, spacing } from '@/constants/theme';
import { useAnnouncements, type AnnouncementInput } from '@/hooks/useAnnouncements';
import type { Announcement } from '@/types';
import { timeAgo } from '@/utils/format';

const EMPTY: AnnouncementInput = { title: '', message: '', linkUrl: '', linkLabel: '', active: true };

/** Confirm dialog that also works on web (Alert buttons are native-only). */
function confirm(title: string, message: string, onYes: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) onYes();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: onYes },
  ]);
}

function Editor({
  initial,
  editing,
  onSave,
  onCancel,
}: {
  initial: AnnouncementInput;
  editing: boolean;
  onSave: (v: AnnouncementInput) => Promise<string | null>;
  onCancel?: () => void;
}) {
  const [v, setV] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<AnnouncementInput>) => setV((p) => ({ ...p, ...patch }));

  const save = async () => {
    const title = v.title.trim();
    const linkUrl = (v.linkUrl ?? '').trim();
    if (!title) return setError('Please add a title.');
    if (linkUrl && !/^https?:\/\//i.test(linkUrl)) return setError('Link must start with https://');
    setBusy(true);
    const err = await onSave({
      title,
      message: v.message.trim(),
      linkUrl,
      linkLabel: (v.linkLabel ?? '').trim(),
      active: v.active,
    });
    setBusy(false);
    if (err) setError(err);
    else {
      setError('');
      if (!editing) setV(EMPTY);
    }
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{editing ? 'Edit announcement' : 'New announcement'}</Text>

      <Text style={styles.label}>
        Title <Text style={{ color: colors.danger }}>*</Text>
      </Text>
      <TextInput
        style={styles.input}
        value={v.title}
        onChangeText={(t) => set({ title: t })}
        placeholder="e.g. Adoption camp this Sunday"
        placeholderTextColor={colors.textMuted}
        maxLength={120}
      />

      <Text style={styles.label}>Message</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={v.message}
        onChangeText={(t) => set({ message: t })}
        placeholder="Details people should know…"
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={1000}
      />

      <View style={styles.row2}>
        <View style={{ flex: 2 }}>
          <Text style={styles.label}>Link (optional)</Text>
          <TextInput
            style={styles.input}
            value={v.linkUrl}
            onChangeText={(t) => set({ linkUrl: t })}
            placeholder="https://worldanimalfoundation.org/…"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="url"
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Button text</Text>
          <TextInput
            style={styles.input}
            value={v.linkLabel}
            onChangeText={(t) => set({ linkLabel: t })}
            placeholder="Learn more"
            placeholderTextColor={colors.textMuted}
            maxLength={40}
          />
        </View>
      </View>

      <View style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.switchLabel}>Show in client app</Text>
          <Text style={styles.switchHint}>Turn off to hide it without deleting.</Text>
        </View>
        <Switch
          value={v.active}
          onValueChange={(a) => set({ active: a })}
          trackColor={{ true: colors.primary }}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={styles.actions}>
        {onCancel ? (
          <Pressable onPress={onCancel} style={[styles.btn, styles.btnGhost]}>
            <Text style={styles.btnGhostText}>Cancel</Text>
          </Pressable>
        ) : null}
        <Pressable
          onPress={save}
          disabled={busy}
          style={({ pressed }) => [styles.btn, styles.btnPrimary, (pressed || busy) && { opacity: 0.8 }]}
        >
          {busy ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name={editing ? 'checkmark' : 'megaphone'} size={16} color={colors.white} />
              <Text style={styles.btnText}>{editing ? 'Save changes' : 'Publish'}</Text>
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function Item({
  item,
  onToggle,
  onEdit,
  onDelete,
}: {
  item: Announcement;
  onToggle: (active: boolean) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <View style={[styles.item, !item.active && styles.itemOff]}>
      <View style={styles.itemHead}>
        <View style={[styles.badge, item.active ? styles.badgeOn : styles.badgeOff]}>
          <Text style={[styles.badgeText, { color: item.active ? colors.primaryDark : colors.textMuted }]}>
            {item.active ? 'LIVE' : 'HIDDEN'}
          </Text>
        </View>
        <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
        <Switch value={item.active} onValueChange={onToggle} trackColor={{ true: colors.primary }} />
      </View>
      <Text style={styles.itemTitle}>{item.title}</Text>
      {item.message ? <Text style={styles.itemMsg}>{item.message}</Text> : null}
      {item.linkUrl ? (
        <Text style={styles.itemLink} numberOfLines={1}>
          🔗 {item.linkLabel || 'Learn more'} · {item.linkUrl}
        </Text>
      ) : null}
      <View style={styles.itemActions}>
        <Pressable onPress={onEdit} style={styles.smallBtn} hitSlop={6}>
          <Ionicons name="create-outline" size={16} color={colors.primary} />
          <Text style={[styles.smallBtnText, { color: colors.primary }]}>Edit</Text>
        </Pressable>
        <Pressable onPress={onDelete} style={styles.smallBtn} hitSlop={6}>
          <Ionicons name="trash-outline" size={16} color={colors.danger} />
          <Text style={[styles.smallBtnText, { color: colors.danger }]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function AnnouncementsScreen() {
  const { items, loading, error, refresh, create, update, remove } = useAnnouncements();
  const [editingId, setEditingId] = useState<string | null>(null);
  const editing = items.find((a) => a.id === editingId);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor={colors.primary} />}
      >
        <Text style={styles.intro}>
          Announcements appear as a banner at the top of the client app's Home screen. Only announcements
          switched on are shown.
        </Text>

        {editing ? (
          <Editor
            key={editing.id}
            editing
            initial={{
              title: editing.title,
              message: editing.message,
              linkUrl: editing.linkUrl ?? '',
              linkLabel: editing.linkLabel ?? '',
              active: editing.active,
            }}
            onSave={async (v) => {
              const err = await update(editing.id, v);
              if (!err) setEditingId(null);
              return err;
            }}
            onCancel={() => setEditingId(null)}
          />
        ) : (
          <Editor key="new" editing={false} initial={EMPTY} onSave={create} />
        )}

        <Text style={styles.section}>All announcements ({items.length})</Text>
        {error ? (
          <Text style={styles.error}>
            Couldn't load announcements: {error}
            {'\n'}Has supabase/announcements.sql been run in Supabase?
          </Text>
        ) : null}
        {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: spacing.lg }} /> : null}
        {!loading && !error && items.length === 0 ? (
          <Text style={styles.empty}>No announcements yet. Write your first one above.</Text>
        ) : null}

        {items.map((a) => (
          <Item
            key={a.id}
            item={a}
            onToggle={(active) => update(a.id, { active })}
            onEdit={() => setEditingId(a.id)}
            onDelete={() =>
              confirm('Delete announcement', `"${a.title}" will be removed permanently.`, () => {
                if (editingId === a.id) setEditingId(null);
                remove(a.id);
              })
            }
          />
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, paddingBottom: spacing.xl * 2 },
  intro: { fontSize: 13, color: colors.textMuted, lineHeight: 19, marginBottom: spacing.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginTop: spacing.md, marginBottom: 6 },
  input: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  row2: { flexDirection: 'row', gap: spacing.sm },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.lg },
  switchLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  switchHint: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  error: { color: colors.danger, fontSize: 13, marginTop: spacing.md },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.lg },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.lg,
    height: 44,
    minWidth: 110,
  },
  btnPrimary: { backgroundColor: colors.primary },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 15 },
  btnGhost: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card },
  btnGhostText: { color: colors.text, fontWeight: '600' },
  section: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
  item: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  itemOff: { borderLeftColor: colors.border, opacity: 0.75 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill },
  badgeOn: { backgroundColor: colors.primaryLight },
  badgeOff: { backgroundColor: colors.background },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  time: { flex: 1, fontSize: 12, color: colors.textMuted },
  itemTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  itemMsg: { fontSize: 14, color: colors.text, lineHeight: 20, marginTop: 4 },
  itemLink: { fontSize: 12, color: colors.primary, marginTop: spacing.sm },
  itemActions: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.md },
  smallBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  smallBtnText: { fontSize: 14, fontWeight: '600' },
});
