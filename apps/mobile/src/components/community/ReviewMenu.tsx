import { createContext, useContext } from 'react';
import { View } from 'react-native';
import { reviewChoices, type PublicReview, type ReviewSource } from '@kora/api';
import { ScalePressable } from '@/components/ui/Pressable';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme';

export type ContentChoice = { kind: 'content'; review: PublicReview; name: string; source: ReviewSource };
export type ReviewPanel = ContentChoice | { kind: 'blocks' } | { kind: 'store'; name: string; reviews: PublicReview[] };
export const ReviewMenuContext = createContext<((panel: ReviewPanel) => void) | null>(null);
export function useReviewMenu() {
  const open = useContext(ReviewMenuContext);
  if (!open) throw new Error('ReviewMenuProvider');
  return open;
}

export function ReviewMenu({ review, source, name }: Omit<ContentChoice, 'kind'>) {
  const t = useTheme();
  const open = useReviewMenu();
  if (!reviewChoices(review, source)) return null;
  return (
    <ScalePressable
      accessibilityRole="button"
      accessibilityLabel={(source === 'review' ? 'Opciones de la opinión de ' : 'Opciones de la respuesta de ') + name}
      testID={'options-' + source + '-' + review.id}
      style={{
        width: 44,
        height: 44,
        marginVertical: -6,
        marginLeft: 'auto',
        flexDirection: 'row',
        gap: 3,
        justifyContent: 'center',
        alignItems: 'center',
      }}
      onPress={() => {
        haptics.select();
        open({ kind: 'content', review, source, name });
      }}
    >
      {[0, 1, 2].map((n) => (
        <View key={n} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.colors.textSecondary }} />
      ))}
    </ScalePressable>
  );
}
