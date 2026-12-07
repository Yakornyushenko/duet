import { useLocale } from '@/context/LocaleContext';
import { t, localizedDateLocale, isEnglish } from '@/i18n';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { AppButton } from '@/components/AppButton';
import { AppInput } from '@/components/AppInput';
import { AppScreen } from '@/components/AppScreen';
import { quotedAppName } from '@/config/app';
import { useApp } from '@/context/AppContext';
import { useDialog } from '@/context/DialogContext';
import { colors, createThemedStyles, radii, spacing, typography } from '@/theme/tokens';
import { JoinPreview, prepareJoinRemote } from '@/services/backend';

export default function PairScreen() {
  useLocale();
  const { couple, createCouple, joinCouple, joinEmptyCouple, refreshWorkspace } = useApp();
  const { showDialog } = useDialog();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<JoinPreview | null>(null);
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const categoryCount = new Set(preview?.categories.map(item => item.label.trim().toLocaleLowerCase(localizedDateLocale()))).size;
  const categoriesValid = !!preview && categoryCount <= 6 && preview.categories.every(item => item.label.trim().length > 0);
  useEffect(() => {
    if (couple?.partnerName) router.replace('/');
  }, [couple?.partnerName]);
  const perform = async (action: () => Promise<void>) => {
    if (loading) return;
    setLoading(true);
    try { await action(); }
    catch (error) {
      showDialog({ title: t("Не получилось подключиться"), message: error && typeof error === 'object' && 'message' in error && typeof error.message === 'string' ? error.message : t("Попробуйте ещё раз."), tone: 'warning' });
    } finally { setLoading(false); }
  };
  const inviteActive = couple?.inviteCode && couple.inviteExpiresAt && new Date(couple.inviteExpiresAt).getTime() > Date.now();
  return <AppScreen contentContainerStyle={styles.content}>
    <AppButton label={t("Вернуться в пространство")} variant="ghost" onPress={() => couple ? router.replace('/(tabs)') : void perform(refreshWorkspace)} />
    <View style={styles.centeredCopy}>
      <Text style={styles.title}>{t("Вместе, когда будете готовы")}</Text>
      <Text style={styles.subtitle}>{t("Даты, желания и заметки доступны и без партнёра.")}</Text>
    </View>
    {!couple ? <AppButton label={t("Открыть моё пространство")} loading={loading} onPress={() => void perform(refreshWorkspace)} /> : <>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("Пригласить партнёра")}</Text>
        <Text style={styles.subtitle}>{t("После подключения все ваши даты, желания, фото и заметки, включая корзину, станут доступны вам обоим.")}</Text>
        {inviteActive && <Text selectable style={styles.code}>{couple.inviteCode}</Text>}
        {inviteActive && <Text style={styles.codeHint}>{"" + t("Код действует до") + " "}{new Date(couple.inviteExpiresAt!).toLocaleString(localizedDateLocale())}</Text>}
        {inviteActive && <AppButton label={t("Поделиться кодом")} onPress={() => void Share.share({message: isEnglish() ? `Join me on ${quotedAppName}. Our couple code: ${couple.inviteCode}` : `Присоединяйся ко мне в приложении ${quotedAppName}. Код нашей пары: ${couple.inviteCode}`})} />}
        <AppButton label={inviteActive ? t("Обновить код") : t("Создать код приглашения")} loading={loading} variant="secondary"
          onPress={() => showDialog({title:t("Открыть общее пространство?"),message:t("Подключившийся по коду человек получит доступ ко всем данным вашего пространства. Передавайте код только своему партнёру. Новый код отменит предыдущий."),
            actions:[{label:t("Создать код"),onPress:()=>perform(createCouple)},{label:t("Отмена"),variant:'ghost'}]})} />
      </View>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("У меня есть код")}</Text>
        <AppInput label={t("Код партнёра")} value={code} editable={!loading} onChangeText={value=>{setCode(value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6));setPreview(null);}} maxLength={6} autoCapitalize="characters" autoCorrect={false} />
        <AppButton label={preview ? t("Обновить список категорий") : t("Продолжить")} loading={loading} disabled={code.length!==6}
          onPress={()=>void perform(async()=>{
            setPreview(null);
            const next = await prepareJoinRemote(code);
            if (next.sourceEmpty) {
              await joinEmptyCouple(next.token);
              return;
            }
            setCategoryNames(Object.fromEntries(next.categories.map(item=>[item.key,item.label])));
            setPreview(next);
          })} />
        {preview && <>
          <Text style={styles.cardTitle}>{t("Категории общего пространства")}</Text>
          <Text style={styles.subtitle}>{t("Одинаковые названия объединятся. Чтобы оставить не больше 6 категорий, укажите одинаковое название для тех, которые хотите объединить. Все даты сохранятся.")}</Text>
          {preview.categories.map((item,index)=><AppInput key={item.key}
            label={`${item.mine ? t("Моя") : t("Партнёра")}: ${categoryNames[item.key]}`}
            value={item.label} editable={!loading} maxLength={40}
            onChangeText={label=>setPreview(current=>current ? {...current,categories:current.categories.map((row,i)=>i===index ? {...row,label} : row)} : current)} />)}
          <Text style={styles.codeHint}>{"" + t("После объединения:") + " "}{categoryCount} {t("из 6 категорий")}</Text>
          <AppButton label={t("Объединить пространства")} loading={loading} disabled={!categoriesValid}
            onPress={()=>showDialog({title:t("Объединить ваши данные?"),message:t("Даты, желания с фото и комментариями, заметки и корзина обоих пользователей станут общими. Личные желания останутся в списках их владельцев. Для счётчика дней используем дату начала отношений партнёра, а если она не задана — вашу. Отменить объединение в приложении нельзя."),
              actions:[{label:t("Объединить"),onPress:()=>perform(()=>joinCouple(preview.token,preview.categories))},{label:t("Отмена"),variant:'ghost'}]})} />
        </>}
      </View>
    </>}
  </AppScreen>;
}

const styles = createThemedStyles({
  content: {
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  waitingContent: {
    justifyContent: 'center',
    gap: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    gap: spacing.lg,
  },
  waitingIcon: {
    alignSelf: 'center',
    width: 72,
    height: 72,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.softAccent,
  },
  centeredCopy: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.muted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.xl,
  },
  fieldCopy: {
    gap: spacing.sm,
  },
  cardTitle: {
    ...typography.sectionTitle,
    color: colors.text,
  },
  codeCard: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xxl,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
  },
  codeLabel: {
    ...typography.label,
    color: colors.muted,
  },
  code: {
    fontSize: 36,
    lineHeight: 44,
    fontWeight: '700',
    letterSpacing: 7,
    color: colors.primary,
  },
  codeHint: {
    ...typography.caption,
    color: colors.muted,
    textAlign: 'center',
  },
  codeInput: {
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 6,
    fontWeight: '600',
  },
  actions: {
    gap: spacing.md,
  },
});
