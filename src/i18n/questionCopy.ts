import { isEnglish } from '@/i18n';
import type { DailyQuestion, DailyQuestionState } from '@/services/dailyQuestions';

export function questionSettingsDescription(state: DailyQuestionState): string {
  return isEnglish() ? state.active ? 'Enabled for both of you' : `${state.preferences.enabled ? 'Waiting for your partner to enable questions' : 'Questions are paused'}. Your history and current question are saved.` : state.active ? 'Включены у обоих' : `${state.preferences.enabled ? 'Ждём, когда партнёр включит вопросы' : 'Вопросы на паузе'}. История и текущий вопрос сохраняются.`;
}

export function questionScheduleLabel(state: DailyQuestionState): string {
  return isEnglish() ? `Shared time: ${state.time}` : `Общее время: ${state.time}`;
}

export function missingQuestionMessage(state: DailyQuestionState, selected: string | null): string {
  return isEnglish() ? selected ? 'This question has not loaded yet. Open the history and tap More.' : state.active ? 'No new question today. You have answered all available questions; more are coming.' : 'A new question will appear when you both enable questions.' : selected ? 'Этот вопрос пока не загружен. Откройте историю и нажмите «Ещё».' : state.active ? 'На сегодня нового вопроса нет. Все доступные вопросы уже пройдены — банк будет пополняться.' : 'Новый вопрос появится, когда вы оба включите раздел.';
}

export function historyToggleLabel(expanded: boolean): string {
  return isEnglish() ? expanded ? 'Hide question history' : 'Open question history' : expanded ? 'Скрыть историю вопросов' : 'Открыть историю вопросов';
}

export function historyAnswerStatus(item: DailyQuestion): string {
  return isEnglish() ? item.cancelled ? 'Cancelled' : item.skipped ? 'Skipped' : item.revealed ? 'Both answered' : `${item.answered_count} of 2 answers` : item.cancelled ? 'Отменён' : item.skipped ? 'Пропущен' : item.revealed ? 'Оба ответили' : `${item.answered_count} из 2 ответов`;
}

export function answerButtonLabel(unchanged: boolean, savedAnswer: string | null): string {
  return isEnglish() ? unchanged ? 'Changes saved' : savedAnswer !== null ? 'Save changes' : 'Answer' : unchanged ? 'Изменения сохранены' : savedAnswer !== null ? 'Сохранить изменения' : 'Ответить';
}
