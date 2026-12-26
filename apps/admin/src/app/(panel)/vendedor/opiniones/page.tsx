'use client';
import { ReviewsBoard } from '@/components/Reviews';
import { PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';

export default function SellerReviews() {
  const { store } = useStore();
  return (
    <>
      <PageHeader
        eyebrow={store!.name}
        title="Opiniones"
        description="Tus respuestas aparecen en la ficha del producto."
      />
      <ReviewsBoard role="seller" storeId={store!.id} />
    </>
  );
}
