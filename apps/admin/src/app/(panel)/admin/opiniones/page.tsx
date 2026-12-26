'use client';
import { ReviewsBoard } from '@/components/Reviews';
import { PageHeader } from '@/components/ui';

export default function AdminReviews() {
  return (
    <>
      <PageHeader
        eyebrow="Catálogo"
        title="Opiniones"
        description="Solo opinan quienes recibieron su compra. El autor verá el motivo si ocultas su opinión."
      />
      <ReviewsBoard role="admin" />
    </>
  );
}
