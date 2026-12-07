import { t } from '@/i18n';
import { AppUser, Couple } from '@/types/domain';

const wishlists = [
  { value: 'together', label: 'Вместе', icon: 'heart-outline' },
  { value: 'creator', label: '', icon: 'person-outline' },
  { value: 'partner', label: '', icon: 'person-outline' },
] as const;
export type Wishlist = typeof wishlists[number]['value'];

export function canManageWishlist(user: AppUser | null, couple: Couple | null, list: Wishlist) {
  if (!user || !couple) return false;
  if (list === 'together') return true;
  return (list === 'creator') === (user.id === couple.createdBy);
}

export function getWishlists(user: AppUser | null, couple: Couple | null) {
  const isCreator = user?.id === couple?.createdBy;
  return wishlists.filter((list) => couple?.partnerName || list.value === 'together'
    || (list.value === 'creator') === isCreator).map((list) => ({
    ...list,
    label: list.value === 'together' ? t(list.label)
      : (list.value === 'creator') === isCreator ? (couple?.partnerName ? user?.displayName ?? t("Мои") : t("Мои"))
        : couple?.partnerName ?? t("Партнёр"),
  }));
}
