import { decodeProductId, variantFromShare } from '@kora/core/product-url';
import { useLocalSearchParams } from 'expo-router';
import { ProductDestination } from '@/components/catalog/ProductLink';

export default function CompactProductLink() {
  const { code, v, variant } = useLocalSearchParams<{
    code: string;
    v?: string | string[];
    variant?: string | string[];
  }>();
  const id = typeof code === 'string' ? decodeProductId(code) : '';
  return <ProductDestination id={id} variant={variantFromShare(variant, v)} />;
}
