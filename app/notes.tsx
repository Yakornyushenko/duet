import { useLocale } from '@/context/LocaleContext';
import { t, localizedDateLocale } from '@/i18n';
import { AppIcon } from '@/components/AppIcon';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/AppScreen';
import { BackButton } from '@/components/BackButton';
import { NotesIcon } from '@/components/NotesIcon';
import { NotePinIcon } from '@/components/NotePinIcon';
import { isChecklistComplete } from '@/utils/notes';
import { AppInput } from '@/components/AppInput';
import { AppButton } from '@/components/AppButton';
import { NoteEditor } from '@/components/NoteEditor';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { supabase } from '@/lib/supabase';
import { emptyNotesTrash, listNotes, Note } from '@/services/notes';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';
import { entityIcons } from '@/utils/entityIcons';

export default function NotesScreen() {
  useLocale();
  const { user, couple } = useApp();
  const { showDialog } = useDialog();
  const [clearing, setClearing] = useState(false);
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState('');
  const [trash, setTrash] = useState(false);
  const [editor, setEditor] = useState<Note | null>(null);
  const creating = editor !== null;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useFocusEffect(useCallback(() => {
    if (!couple || !supabase) { setLoading(false); return; }
    let active = true;
    let controller: AbortController | undefined;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      try {
        const result = await listNotes(couple.id, request.signal);
        if (active && !request.signal.aborted) { setNotes(result); setError(''); }
      } catch {
        if (active && !request.signal.aborted) setError(t("Не удалось загрузить заметки. Проверьте подключение и настройку базы."));
      } finally {
        if (active && !request.signal.aborted) setLoading(false);
      }
    };
    void load();
    const channel = supabase.channel(`notes:${couple.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes', filter: `couple_id=eq.${couple.id}` }, () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => void load(), 150);
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'notes' }, () => {
        clearTimeout(debounce);
        debounce = setTimeout(() => void load(), 150);
      }).subscribe((status) => { if (status === 'SUBSCRIBED') void load(); });
    return () => { active = false; controller?.abort(); clearTimeout(debounce); void supabase?.removeChannel(channel); };
  }, [couple?.id, user?.id, revision]));

  const visibleNotes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return notes.filter((note) => Boolean(note.deleted_at) === trash &&
      [note.title, note.body, ...note.items.map((item) => item.text)].join('\n').toLocaleLowerCase().includes(query))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updated_at.localeCompare(a.updated_at));
  }, [notes, search, trash]);

  const create = (kind: Note['kind']) => {
    if (!couple || creating) return;
      setEditor({ id: '', couple_id: couple.id, kind, title: '', body: '', items: [],
        icon: kind === 'checklist' ? 'checklist' : 'note', pinned: false, deleted_at: null,
        version: 0, updated_at: '', updated_by: user?.id ?? null });
  };

  return (
    <AppScreen scroll={false}>
      <View style={styles.header}>
        <BackButton onPress={() => router.back()} />
        <Text style={styles.title}>{t("Заметки")}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={trash ? t("Все заметки") : t("Корзина")} onPress={() => setTrash(!trash)} style={styles.icon}>
          {trash ? <NotesIcon /> : <AppIcon name="trash-outline" size={23} color={colors.primary} />}
        </Pressable>
      </View>
      <AppInput label="" accessibilityLabel={t("Поиск заметок")} placeholder={t("Найти в наших заметках")} value={search} onChangeText={setSearch} />
      {trash ? <Text style={styles.section}>{t("Корзина · можно восстановить")}</Text> : (
        <View style={styles.actions}>
          <AppButton label={t("＋ Заметка")} fullWidth={false} variant="secondary" disabled={creating} onPress={() => void create('text')} />
          <AppButton label={t("＋ Чек-лист")} fullWidth={false} variant="secondary" disabled={creating} onPress={() => void create('checklist')} />
        </View>
      )}
      {error ? <View><Text style={styles.error}>{error}</Text><AppButton label={t("Повторить")} variant="ghost" onPress={() => setRevision((v) => v + 1)} /></View> : null}
      {loading ? <ActivityIndicator color={colors.primary} /> : null}
      <FlatList
        data={visibleNotes} keyExtractor={(note) => note.id} style={styles.list}
        contentContainerStyle={styles.listContent}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={!loading && !error ? <Text style={styles.empty}>{search ? t("Ничего не найдено") : trash ? t("В корзине пока пусто") : t("Здесь будут наши идеи, списки и важные мелочи.")}</Text> : null}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="button" onPress={() => setEditor(item)} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
            <View style={styles.cardHeader}>
              <AppIcon name={entityIcons[item.icon] ?? (item.kind === 'checklist' ? 'checkbox-outline' : 'document-text-outline')} size={21} color={colors.primary} />
              {item.kind === 'checklist' && isChecklistComplete(item) ? <AppIcon name="checkmark-circle" size={16} color={colors.primary} /> : null}
              <Text style={styles.cardTitle} numberOfLines={2}>{item.title.trim() || t("Без названия")}</Text>
              {item.pinned && <NotePinIcon pinned size={22} />}
            </View>
            <Text style={styles.preview} numberOfLines={3}>{item.kind === 'text' ? item.body || t("Пока без текста") : item.items.slice(0, 3).map((entry) => `${entry.done ? '☑' : '☐'} ${entry.text}`).join('\n') || t("Пока без пунктов")}</Text>
            <Text style={styles.meta}>{item.updated_by === user?.id ? user?.displayName : couple?.partnerName || t("Партнёр")} · {new Date(item.updated_at).toLocaleString(localizedDateLocale(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</Text>
          </Pressable>
        )}
      />
      {trash && <AppButton label={t("Очистить корзину")} variant="danger" loading={clearing}
        disabled={loading || !couple || !notes.some((note) => note.deleted_at)}
        onPress={() => {
          const targets = notes.filter((note) => note.deleted_at);
          showDialog({
            title: t("Очистить корзину?"),
            message: t("Все заметки в корзине, включая скрытые поиском, будут удалены навсегда у вас обоих. Восстановить их не получится."),
            tone: 'danger',
            actions: [{ label: t("Удалить навсегда"), variant: 'danger', onPress: async () => {
              if (!couple || clearing) return;
              setClearing(true);
              try {
                const removed = new Set(await emptyNotesTrash(couple.id, targets));
                setNotes((current) => current.filter((note) => !removed.has(note.id)));
                setRevision((value) => value + 1);
                if (removed.size < targets.length) showDialog({ title: t("Корзина обновилась"), message: t("Часть заметок уже изменена или восстановлена. Они не удалены.") });
              } catch { showDialog({ title: t("Не удалось очистить корзину"), message: t("Проверьте подключение и попробуйте снова."), tone: 'danger' }); }
              finally { setClearing(false); }
            } }, { label: t("Отмена"), variant: 'ghost' }],
          });
        }} />}
      {editor && <NoteEditor key={editor.id} initial={editor} remote={notes.find((note) => note.id === editor.id)}
        onClose={() => setEditor(null)} onSaved={(note) => setNotes((current) => [note, ...current.filter((item) => item.id !== note.id)])} />}
    </AppScreen>
  );
}

const styles = createThemedStyles({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  title: { ...typography.title, color: colors.text, flex: 1 },
  icon: { width: 44, height: 44, borderRadius: radii.md, backgroundColor: colors.softAccent, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginVertical: spacing.lg },
  section: { ...typography.label, color: colors.muted, marginVertical: spacing.lg },
  error: { ...typography.caption, color: colors.danger },
  list: { flex: 1 }, listContent: { gap: spacing.md, paddingBottom: spacing.lg },
  card: { backgroundColor: colors.surface, padding: spacing.lg, borderRadius: radii.lg, gap: spacing.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { ...typography.cardTitle, color: colors.text, flex: 1 },
  preview: { ...typography.body, color: colors.muted }, meta: { ...typography.caption, color: colors.muted },
  empty: { ...typography.body, color: colors.muted, textAlign: 'center', paddingVertical: spacing.xxxl },
  pressed: { transform: [{ scale: 1.01 }] },
});
