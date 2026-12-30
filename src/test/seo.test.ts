import { describe, expect, it } from "vitest";

import { SITE, absoluteUrl, pageHead, structuredData } from "@/lib/seo";

describe("SEO metadata", () => {
  it("publishes absolute social images and a pt-BR locale", () => {
    const meta = pageHead().meta as Array<Record<string, string>>;
    const byKey = (key: string, value: string) => meta.find((entry) => entry[key] === value);

    expect(byKey("property", "og:image")?.["content"]).toBe(absoluteUrl(SITE.ogImage));
    expect(byKey("property", "og:locale")?.["content"]).toBe("pt_BR");
    expect(byKey("name", "robots")?.["content"]).toContain("index");
    expect(byKey("name", "theme-color")?.["content"]).toBe(SITE.themeColor);
  });

  it("keeps canonical links on the route so each page points at itself", () => {
    expect(pageHead({ path: "/painel" }).links).toEqual([]);
  });

  it("describes the agency as a marketing agency in Brazil", () => {
    const graph = structuredData()["@graph"];
    const organization = graph.find((node) => node["@type"] === "MarketingAgency");

    expect(organization?.name).toBe(SITE.name);
    expect(organization?.areaServed).toEqual({ "@type": "Country", name: "Brasil" });
    expect(organization?.makesOffer).toHaveLength(5);
    expect(graph.some((node) => node["@type"] === "WebSite")).toBe(true);
  });
});
