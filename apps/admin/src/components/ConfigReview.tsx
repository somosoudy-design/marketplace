'use client';
import { useState, type ReactNode } from 'react';
import { type BoundPanel, usePanelDecision } from '@/lib/panel-decision';
import { type RecordChange, applyRecord, stillCurrent } from '@/lib/config-records';
import { Button, Dialog, Notice } from './ui';
import './configuration.css';

export type EditLine = { label: string; before?: string; after: string };
export type ReviewInfo = {
  title: string;
  subject: string;
  detail?: ReactNode;
  lines: EditLine[];
  action?: string;
  danger?: boolean;
};
export function RecordReview({
  info,
  change,
  back,
  done,
  blocked,
}: {
  info: ReviewInfo;
  change: RecordChange;
  back: () => void;
  done: () => void;
  blocked: () => void;
}) {
  return (
    <ConfigReview
      info={info}
      back={back}
      done={done}
      blocked={blocked}
      verify={(bound) => stillCurrent(bound, change)}
      submit={(bound) => applyRecord(bound, change)}
      invalidate={['crud', 'payment-methods', 'methods-ref', 'zones-ref', 'app-settings', 'setting']}
    />
  );
}

export function ConfigReview({
  info,
  verify,
  submit,
  invalidate,
  done,
  blocked,
  back,
  children,
}: {
  info: ReviewInfo;
  verify: (bound: BoundPanel) => Promise<boolean>;
  submit: (bound: BoundPanel) => Promise<void>;
  invalidate: string[];
  done: () => void;
  blocked: () => void;
  back: () => void;
  children?: ReactNode;
}) {
  const [initial] = useState(() => ({ info, verify, submit }));
  const decision = usePanelDecision({
    enabled: initial.info.lines.length > 0,
    verify: initial.verify,
    submit: initial.submit,
    invalidate,
    complete: done,
    staleMessage:
      'Los datos cambiaron desde que los abriste. No se envió el cambio. Revisa la versión actual en la lista.',
  });
  const review = initial.info;
  const exit = decision.issue ? blocked : back;
  return (
    <Dialog
      open
      busy={decision.pending}
      title={review.title}
      onClose={exit}
      footer={
        <>
          <Button type="button" variant="secondary" disabled={decision.pending} onClick={exit}>
            {decision.issue ? 'Entendido' : 'Volver'}
          </Button>
          {!decision.issue && (
            <Button
              type="button"
              variant={review.danger ? 'danger' : 'primary'}
              loading={decision.pending}
              onClick={decision.confirm}
            >
              {review.action ?? 'Confirmar'}
            </Button>
          )}
        </>
      }
    >
      {decision.issue && (
        <div role="alert" className="mb-3">
          <Notice tone="warning">
            {decision.issue}
            {children}
          </Notice>
        </div>
      )}
      <p className="text-base font-semibold [overflow-wrap:anywhere]">{review.subject}</p>
      {review.detail && <div className="mt-1 text-sm text-ink-2">{review.detail}</div>}
      <dl className="config-summary">
        {review.lines.map(({ label, before, after }, index) => (
          <div key={index}>
            <dt>{label}</dt>
            {before !== undefined && <dd className="config-before">Antes · {before || 'Sin definir'}</dd>}
            <dd>{after || 'Sin definir'}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
