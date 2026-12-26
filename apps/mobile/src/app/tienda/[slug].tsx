import { Redirect, useLocalSearchParams } from 'expo-router';
import { storeParams } from '@/lib/catalog-params';
export default function StoreLink() {
  const params = storeParams(useLocalSearchParams());
  if (!params.slug) return <Redirect href="/explore" />;
  return <Redirect href={{ pathname: '/store/[slug]', params: { ...params, slug: params.slug } }} />;
}
