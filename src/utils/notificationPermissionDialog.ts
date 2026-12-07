import { quotedAppName } from '@/config/app';
import { useDialog } from '@/context/DialogContext';
import { isEnglish, t } from '@/i18n';

export function showNotificationPermissionDialog(
  showDialog: ReturnType<typeof useDialog>['showDialog'],
  openSystemSettings: () => Promise<void>,
) {
  showDialog({
    title: t('Разрешите уведомления'),
    message: isEnglish()
      ? `Enable notifications for ${quotedAppName} in your phone settings.`
      : `Включите уведомления для приложения ${quotedAppName} в настройках телефона.`,
    tone: 'warning',
    actions: [
      { label: t('Открыть настройки'), onPress: openSystemSettings },
      { label: t('Отмена'), variant: 'ghost' },
    ],
  });
}
