/** 社区规则、隐私政策这类纯文字页面。 */
export function TextPage({ title, updated, intro, sections, children }: { title: string; updated: string; intro?: string; sections: readonly (readonly [string, readonly string[]])[]; children?: React.ReactNode }) {
  return (
    <article className="panel p-5 sm:p-8">
      <h1 className="text-[28px] font-black leading-tight">{title}</h1>
      <p className="mt-1 text-sm text-muted">{updated}</p>
      {intro && <p className="mt-5 text-[15px] leading-relaxed">{intro}</p>}
      {sections.map(([head, items]) => (
        <section key={head} className="mt-7">
          <h2 className="mb-2 text-[17px] font-bold">{head}</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed">
            {items.map((x) => <li key={x}>{x}</li>)}
          </ul>
        </section>
      ))}
      {children}
    </article>
  );
}
