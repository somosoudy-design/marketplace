import { useLocalSearchParams } from 'expo-router';
import { variantFromShare } from '@kora/core/product-url';
import { LegacyProductLink } from '@/components/catalog/ProductLink';

export default function ProductLink() {
  const { slug, v, variant } = useLocalSearchParams<{
    slug: string;
    variant?: string | string[];
    v?: string | string[];
  }>();
  const choice = variantFromShare(variant, v);
  return (
    <LegacyProductLink
      key={JSON.stringify([slug, choice])}
      slug={typeof slug === 'string' ? slug : ''}
      variant={choice}
    />
  );
}
