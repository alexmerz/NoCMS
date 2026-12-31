// The content of a website as data for other modules. "format" changes when a field gets another meaning or disappears, not when one is added
export function inventory(site) {
  const { config } = site;
  const chunks = (md) => (md?.chunks ?? []);
  const textOf = (p) => chunks(p.md).flatMap((c) => (c.block ? [c.block.content ?? '', ...Object.values(c.block.values ?? {}), ...chunks(site.blockOf(p.l, c.block.name)?.md).map((x) => x.text ?? '')] : [c.text])).join('\n');
  const at = (address) => ({ address, url: site.urlOf(address) });
  return {
    format: 1,
    name: config.name,
    timeZone: config.timeZone,
    domains: site.domains.map((d) => d.base),
    forwarded: site.forwarded,
    languages: Object.fromEntries(Object.entries(config.languages).map(([l, { label, fallback }]) => [l, { label, fallback }])),
    // shownFrom: a country version shows this content from its default version
    pages: site.livePages.map((p) => ({
      ...at(p.address), kind: p.article ? 'article' : 'page', id: p.id, language: p.l, where: p.where, shownFrom: p.origin?.l, canonical: site.canonicalOf(p), index: p.robotsIndex !== 'noindex',
      title: p.title, seoTitle: p.seoTitle, abstract: p.abstract, seoDescription: p.seoDescription, searchIntent: p.searchIntent, category: p.primaryCategory, variantGroup: p.variantGroup, synchronized: p.synchronized,
      firstPublished: p.firstPublished, displayPublished: p.displayPublished, lastModified: p.lastModified, recheck: p.recheck, text: textOf(p),
    })),
    lists: [...site.overviews, ...site.profiles, ...site.archives].map((o) => ({ ...at(o.address), kind: o.kind, id: o.id, language: o.l, canonical: site.canonicalOf(o) })),
    unpublished: site.pages.filter((p) => !p.live && p.address).map((p) => ({ ...at(p.address), where: p.where, publishAt: p.publishAt })),
    redirects: (Array.isArray(site.redirects) ? site.redirects : []).filter((r) => r?.from).map((r) => ({ from: site.urlOf(r.from), to: r.to === undefined ? undefined : site.urlOf(r.to), status: r.status ?? 301 })),
  };
}
