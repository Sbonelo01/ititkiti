type LegalPageHeaderProps = {
  eyebrow: string;
  title: string;
  lede?: string;
};

export default function LegalPageHeader({ eyebrow, title, lede }: LegalPageHeaderProps) {
  return (
    <header className="mb-8">
      <p className="badge badge-primary badge-soft font-bold uppercase tracking-wide">{eyebrow}</p>
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-base-content sm:text-4xl">{title}</h1>
      {lede ? <p className="mt-3 max-w-2xl text-base text-base-content/70">{lede}</p> : null}
    </header>
  );
}
