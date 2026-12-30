export const SITE = {
  name: "Agência AFRICA",
  url: "https://agenciaafrica.com.br",
  title: "AFRICA — Marketing digital de alta performance",
  description:
    "Agência AFRICA: tráfego pago no Google e Meta Ads, automação de leads, branding e landing pages de alta performance. Ideias ousadas que viram crescimento real.",
  locale: "pt_BR",
  language: "pt-BR",
  themeColor: "#0a0a0a",
  ogImage: "/og/africa-og.png",
  ogImageAlt: "AFRICA — marketing digital de alta performance",
  whatsapp: "https://wa.me/558398907010",
  telephone: "+55 83 9890-7010",
  email: "contato@agenciaafrica.com.br",
} as const;

export function absoluteUrl(path = "/") {
  return new URL(path, SITE.url).toString();
}

type PageHeadInput = {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  noindex?: boolean;
};

/** Meta and link tags shared by every route. */
export function pageHead({
  title = SITE.title,
  description = SITE.description,
  path = "/",
  image = SITE.ogImage,
  noindex = false,
}: PageHeadInput = {}) {
  const canonical = absoluteUrl(path);
  const imageUrl = absoluteUrl(image);

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "theme-color", content: SITE.themeColor },
      { name: "color-scheme", content: "dark" },
      {
        name: "robots",
        content: noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large",
      },
      { property: "og:site_name", content: SITE.name },
      { property: "og:locale", content: SITE.locale },
      { property: "og:type", content: "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: imageUrl },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: SITE.ogImageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: imageUrl },
      { name: "twitter:image:alt", content: SITE.ogImageAlt },
    ],
    links: [],
  };
}

/** Organization + WebSite graph, emitted once from the root route. */
export function structuredData() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "MarketingAgency",
        "@id": `${SITE.url}/#organization`,
        name: SITE.name,
        url: SITE.url,
        logo: absoluteUrl("/africa-logo-official.png"),
        image: absoluteUrl(SITE.ogImage),
        description: SITE.description,
        areaServed: { "@type": "Country", name: "Brasil" },
        knowsLanguage: ["pt-BR"],
        telephone: SITE.telephone,
        email: SITE.email,
        sameAs: [SITE.whatsapp],
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "sales",
          telephone: SITE.telephone,
          url: SITE.whatsapp,
          availableLanguage: ["Portuguese"],
        },
        makesOffer: [
          "Tráfego pago (Google Ads e Meta Ads)",
          "Automação de leads",
          "Branding e direção de arte",
          "Landing pages e desenvolvimento web",
          "Tecnologia, IA e automações",
        ].map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        url: SITE.url,
        name: SITE.name,
        inLanguage: SITE.language,
        publisher: { "@id": `${SITE.url}/#organization` },
      },
    ],
  };
}
