import type { ReactNode } from 'react';
import { BrandMark } from './BrandMark';

export function PanelMessage({ heading, message, children, detail }: {
  heading: string;
  message: string;
  children: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <main className="panel-access" aria-labelledby="panel-feedback">
      <section className="panel-access-form panel-message">
        <header>
          <BrandMark access />
          <h1 id="panel-feedback" className="font-display">{heading}</h1>
          <p>{message}</p>
        </header>
        {detail}
        <div className="panel-message-actions">{children}</div>
      </section>
    </main>
  );
}
