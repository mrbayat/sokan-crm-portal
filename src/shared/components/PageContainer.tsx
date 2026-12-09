import type { ReactNode } from 'react';

export interface PageContainerProps {
  title: string;
  description?: string | undefined;
  extra?: ReactNode | undefined;
  children?: ReactNode | undefined;
}

export function PageContainer({ title, description, extra, children }: PageContainerProps) {
  return (
    <section className="flex flex-col gap-5 text-start">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="m-0 text-2xl font-semibold text-text-primary">{title}</h1>
          {description ? <p className="mt-1 mb-0 text-text-secondary">{description}</p> : null}
        </div>
        {extra ? <div className="flex flex-wrap items-center gap-2">{extra}</div> : null}
      </div>
      {children}
    </section>
  );
}
