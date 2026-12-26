import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View, Platform } from 'react-native';
import { useTheme } from '@/theme';
import { apiForActor } from '@/lib/supabase';
import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { Icon } from '@/components/ui/Icon';
import { ScalePressable } from '@/components/ui/Pressable';
import { Banner } from '@/components/ui/States';

export const policyKey = (id: string) => ['community-policy', id] as const;
export function useParticipationRules(id: string, enabled: boolean) {
  const [agreed, setAgreed] = useState<string | null>(null);
  const q = useQuery({
    queryKey: policyKey(id),
    enabled: enabled && !!id,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const bound = await apiForActor(id);
      const value = await bound.api.ugc.status();
      await bound.assertCurrent();
      return value;
    },
  });
  const accepted = !!q.data && (q.data.accepted || q.data.version === agreed);
  return {
    q,
    agreed,
    setAgreed,
    accepted,
    ready: accepted && q.isSuccess && !q.isFetching && q.fetchStatus !== 'paused',
  };
}
type Rules = ReturnType<typeof useParticipationRules>;
export function ParticipationRules({
  rules,
  locked,
  action = 'enviar mi mensaje',
}: {
  rules: Rules;
  locked: boolean;
  action?: string;
}) {
  const { q, agreed, setAgreed } = rules;
  const [expanded, expand] = useState<boolean>();
  const t = useTheme();
  if (q.fetchStatus === 'paused')
    return (
      <Text color="textSecondary" variant="caption">
        Se necesita conexión para consultar las normas.
      </Text>
    );
  if (q.error)
    return (
      <Banner tone="warning" body="No pudimos consultar las normas.">
        <Button variant="ghost" title="Reintentar" onPress={() => q.refetch()} />
      </Banner>
    );
  const value = q.data;
  if (!value)
    return (
      <Text color="textSecondary" variant="caption">
        Consultando las normas…
      </Text>
    );
  const show = expanded ?? !value.accepted;
  const checked = agreed === value.version;
  const toggle = () => {
    if (!locked) setAgreed(checked ? null : value.version);
  };
  const keyboard =
    Platform.OS === 'web'
      ? {
          onKeyDown: (e: { key: string; preventDefault(): void }) => {
            if (e.key === ' ') {
              e.preventDefault();
              toggle();
            }
          },
        }
      : {};
  return (
    <View style={{ gap: 6 }}>
      <ScalePressable
        accessibilityRole="button"
        accessibilityState={{ expanded: show }}
        onPress={() => expand(!show)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 }}
      >
        <Text color="textSecondary" variant="caption" style={{ flex: 1, fontWeight: '600' }}>
          {value.policy.title}
          {value.accepted ? ' · Aceptadas' : ''}
        </Text>
        <Icon size={18} color={t.colors.textSecondary} name={show ? 'chevron-up' : 'chevron-down'} />
      </ScalePressable>
      {show
        ? value.policy.paragraphs.map((p, i) => (
            <Text key={i} color="textSecondary" variant="bodySmall">
              {p}
            </Text>
          ))
        : null}
      {!value.accepted ? (
        <ScalePressable
          testID="community-agree"
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled: locked }}
          aria-checked={checked}
          onPress={toggle}
          disabled={locked}
          {...keyboard}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingVertical: 6 }}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderWidth: 1.5,
              borderColor: checked ? t.colors.brand : t.colors.borderStrong,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 6,
              backgroundColor: checked ? t.colors.brand : t.colors.surface,
            }}
          >
            {checked ? <Icon size={16} color={t.colors.onBrand} name="check" /> : null}
          </View>
          <Text variant="bodySmall" style={{ flex: 1 }}>
            He leído y acepto estas normas para {action}.
          </Text>
        </ScalePressable>
      ) : null}
    </View>
  );
}
