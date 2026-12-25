import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Header, ArrowIcon } from "@/components/landor/Header";
import { Reveal } from "@/components/landor/Reveal";
import { SiteFooter } from "@/components/landor/SiteFooter";
import { ContactButtons } from "@/components/landor/ContactButtons";
import { POSTS, getPost, type Post } from "@/data/posts";

export const Route = createFileRoute("/blog/$slug")({
  loader: ({ params }) => {
    const post = getPost(params.slug);
    if (!post) throw notFound();
    return { post };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Article not found — Home Craft" }, { name: "robots", content: "noindex" }] };
    }
    const { post } = loaderData;
    const title = post.metaTitle;
    const description = post.metaDescription;
    const url = `https://www.homecraft.co.in/blog/${params.slug}`;
    const image = `https://www.homecraft.co.in${post.img}`;
    const wordCount = post.sections.reduce(
      (n, s) =>
        n +
        s.body.join(" ").split(/\s+/).length +
        (s.list?.join(" ").split(/\s+/).length ?? 0) +
        (s.subsections?.reduce((count, subsection) => count + subsection.body.join(" ").split(/\s+/).length, 0) ?? 0) +
        (s.table?.rows.flat().join(" ").split(/\s+/).length ?? 0),
      0,
    ) + (post.faqs?.reduce((count, faq) => count + `${faq.question} ${faq.answer}`.split(/\s+/).length, 0) ?? 0);
    const hasExistingDateMetadata = post.slug !== "porwal-road-commercial-shops-offices-guide";
    const published = hasExistingDateMetadata ? "2026-08-01" : undefined;
    const modified = hasExistingDateMetadata ? "2026-10-18" : undefined;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { name: "keywords", content: post.keyword },
        { name: "robots", content: "index, follow, max-image-preview:large" },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "og:site_name", content: "Home Craft Real Estate" },
        { property: "og:locale", content: "en_IN" },
        ...(published ? [{ property: "article:published_time", content: published }] : []),
        ...(modified ? [{ property: "article:modified_time", content: modified }] : []),
        { property: "article:section", content: post.cat },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Article",
                headline: post.title,
                description: post.metaDescription,
                image,
                articleSection: post.cat,
                inLanguage: "en-IN",
                wordCount,
                ...(published ? { datePublished: published } : {}),
                ...(modified ? { dateModified: modified } : {}),
                author: { "@type": "Organization", name: "Home Craft Real Estate", url: "https://www.homecraft.co.in" },
                publisher: {
                  "@type": "Organization",
                  name: "Home Craft Real Estate",
                  url: "https://www.homecraft.co.in",
                  logo: { "@type": "ImageObject", url: "https://www.homecraft.co.in/favicon.png" },
                },
                mainEntityOfPage: url,
                about: post.keyword,
              },
              ...(post.faqs?.length
                ? [
                    {
                      "@type": "FAQPage",
                      mainEntity: post.faqs.map((faq) => ({
                        "@type": "Question",
                        name: faq.question,
                        acceptedAnswer: { "@type": "Answer", text: faq.answer },
                      })),
                    },
                  ]
                : []),
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: "https://www.homecraft.co.in/" },
                  { "@type": "ListItem", position: 2, name: "Insights", item: "https://www.homecraft.co.in/blog" },
                  { "@type": "ListItem", position: 3, name: post.title, item: url },
                ],
              },
            ],
          }),
        },
      ],
    };
  },

  notFoundComponent: PostNotFound,
  component: PostPage,
});

function PostNotFound() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <div className="mx-auto max-w-3xl px-6 py-48 text-center">
        <h1 className="display-lg">Article not found</h1>
        <p className="mt-4 text-muted-foreground">This guide may have been moved or renamed.</p>
        <Link
          to="/blog"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-4 text-sm text-accent-foreground transition-all duration-300 hover:gap-4"
        >
          Back to insights
          <ArrowIcon />
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}

function PostPage() {
  const { post } = Route.useLoaderData() as { post: Post };
  const related = POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />

      <main className="pt-32">
        <article>
          <header className="mx-auto max-w-3xl px-6">
            <Link
              to="/blog"
              className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-accent"
            >
              ← All insights
            </Link>
            <div className="mt-8 flex flex-wrap items-center gap-3 text-xs uppercase tracking-widest">
              <span className="rounded-full bg-accent px-3 py-1 text-accent-foreground">
                {post.cat}
              </span>
              <span className="text-muted-foreground">{post.date}</span>
              <span className="text-muted-foreground">· {post.readTime}</span>
            </div>
            <h1 className="mt-6 font-display text-4xl leading-[1.08] tracking-tight lg:text-6xl">
              {post.title}
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">{post.excerpt}</p>
            <div className="mt-8 flex items-center gap-3 border-t border-border pt-6">
              <img src={post.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
              <div>
                <p className="text-sm">{post.author}</p>
                <p className="text-xs text-muted-foreground">Home Craft Real Estate, Pune</p>
              </div>
            </div>
          </header>

          <div className="rise-in mx-auto mt-12 max-w-[1200px] px-6">
            <img
              src={post.img}
              alt={post.title}
              className="h-[280px] w-full rounded-3xl object-cover lg:h-[520px]"
            />
          </div>

          <div className="mx-auto max-w-3xl px-6 py-16 lg:py-24">
            {post.sections.map((s, i) => (
              <Reveal key={s.heading} delay={i * 60} className="mb-12">
                <h2 className="font-display text-2xl leading-snug lg:text-3xl">
                  <span className="mr-3 text-accent">{String(i + 1).padStart(2, "0")}</span>
                  {s.heading}
                </h2>
                {s.body.map((para) => (
                  <p key={para} className="mt-5 leading-relaxed text-muted-foreground">
                    {para}
                  </p>
                ))}
                {s.subsections?.map((subsection) => (
                  <section key={subsection.heading} className="mt-8">
                    <h3 className="font-display text-xl leading-snug lg:text-2xl">{subsection.heading}</h3>
                    {subsection.body.map((para) => (
                      <p key={para} className="mt-4 leading-relaxed text-muted-foreground">
                        {para}
                      </p>
                    ))}
                  </section>
                ))}
                {s.list && (
                  <ul className="mt-6 space-y-3 rounded-2xl border border-border bg-card p-6">
                    {s.list.map((item) => (
                      <li key={item} className="flex gap-3 text-sm">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {s.table && (
                  <div className="mt-6 overflow-x-auto rounded-2xl border border-border">
                    <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                      <thead className="bg-secondary">
                        <tr>
                          {s.table.headers.map((header) => (
                            <th key={header} scope="col" className="px-4 py-3 font-medium text-foreground">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {s.table.rows.map((row) => (
                          <tr key={row[0]} className="border-t border-border align-top">
                            {row.map((cell, cellIndex) => (
                              <td key={`${row[0]}-${cellIndex}`} className="px-4 py-3 leading-relaxed text-muted-foreground">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Reveal>
            ))}

            {post.internalLinks && (
              <nav aria-label="Related Home Craft pages" className="mb-12 rounded-2xl border border-border bg-card p-6 lg:p-8">
                <p className="text-xs uppercase tracking-widest text-accent">Explore related pages</p>
                <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                  {post.internalLinks.map((internalLink) => (
                    <li key={internalLink.kind}>
                      {internalLink.kind === "area" ? (
                        <Link
                          to="/blog/$slug"
                          params={{ slug: "Dhanori-road-lohegaon-property-guide" }}
                          className="text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
                        >
                          {internalLink.label}
                        </Link>
                      ) : (
                        <Link
                          to="/"
                          hash={internalLink.kind === "listings" ? "projects" : "contact"}
                          className="text-sm text-muted-foreground underline-offset-4 hover:text-accent hover:underline"
                        >
                          {internalLink.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            {post.faqs?.length ? (
              <section aria-labelledby="article-faq-heading" className="mb-12">
                <h2 id="article-faq-heading" className="font-display text-2xl leading-snug lg:text-3xl">
                  Frequently asked questions
                </h2>
                <div className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card px-6">
                  {post.faqs.map((faq) => (
                    <div key={faq.question} className="py-5">
                      <h3 className="font-medium">{faq.question}</h3>
                      <p className="mt-2 leading-relaxed text-muted-foreground">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {!post.internalLinks && <nav aria-label="Featured properties" className="mt-4 rounded-2xl border border-border bg-card p-6 lg:p-8">
              <p className="text-xs uppercase tracking-widest text-accent">Featured properties in Pune</p>
              <ul className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  { id: "pride-world-city-atlantis", label: "Pride World City Atlantic, Charholi" },
                  { id: "shubh-gateways-viman", label: "Shubh Gateways, Viman Nagar" },
                  { id: "rent-nyati-era-dhanori", label: "Nyati Era rentals, Dhanori" },
                ].map((l) => (
                  <li key={l.id}>
                    <Link
                      to="/property/$id"
                      params={{ id: l.id }}
                      className="group flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-accent"
                    >
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span className="underline-offset-4 group-hover:underline">{l.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>}

            <div className="mt-4 rounded-3xl bg-surface-dark p-8 text-surface-dark-foreground lg:p-12">
              <p className="eyebrow-light">Talk to Home Craft</p>
              <h3 className="mt-4 font-display text-2xl leading-snug lg:text-3xl">
                {post.closingCta ? "Need help with a commercial space?" : "Want this checked for a specific property?"}
              </h3>
              {!post.closingCta && (
                <p className="mt-4 max-w-xl text-white/60">
                  Share the details and our Pune desk will review the paperwork, pricing and locality
                  with you — no obligation.
                </p>
              )}
              <ContactButtons tone="dark" size="lg" className="mt-8" />
              {post.closingCta && <p className="mt-6 text-sm text-white/80">{post.closingCta}</p>}
            </div>
          </div>
        </article>

        <section className="border-t border-border py-20 lg:py-28">
          <div className="mx-auto max-w-[1600px] px-6 lg:px-10">
            <h2 className="display-lg">Keep reading</h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {related.map((p, i) => (
                <Reveal key={p.slug} delay={i * 110}>
                  <Link
                    to="/blog/$slug"
                    params={{ slug: p.slug }}
                    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-500 hover:-translate-y-1.5 hover:border-accent/40 hover:shadow-lg"
                  >
                    <div className="overflow-hidden">
                      <img
                        src={p.img}
                        alt={p.title}
                        loading="lazy"
                        className="h-48 w-full object-cover transition-transform duration-[1200ms] group-hover:scale-110"
                      />
                    </div>
                    <div className="p-6">
                      <span className="text-xs uppercase tracking-widest text-accent">{p.cat}</span>
                      <h3 className="mt-3 text-lg leading-snug transition-colors group-hover:text-accent">
                        {p.title}
                      </h3>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
