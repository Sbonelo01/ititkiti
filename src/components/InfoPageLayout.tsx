import type { ReactNode } from "react";

type InfoPageLayoutProps = {
  eyebrow?: string;
  title: string;
  lede?: string;
  updated?: string;
  children: ReactNode;
};

export function InfoPageLayout({ eyebrow, title, lede, updated, children }: InfoPageLayoutProps) {
  return (
    <div className="bg-base-200">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
        {eyebrow ? (
          <p className="text-sm font-bold uppercase tracking-wide text-cta">{eyebrow}</p>
        ) : null}
        <h1 className="mt-1 text-3xl font-extrabold text-gray-900 sm:text-4xl">{title}</h1>
        {lede ? <p className="mt-3 max-w-2xl text-base leading-7 text-gray-700">{lede}</p> : null}
        {updated ? <p className="mt-2 text-sm text-gray-600">Last updated {updated}</p> : null}
        <div className="prose-tikiti mt-8 rounded-2xl bg-white p-6 ring-1 ring-black/5 sm:p-8">{children}</div>
      </div>
    </div>
  );
}
