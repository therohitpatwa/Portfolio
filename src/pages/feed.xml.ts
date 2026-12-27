import type { APIRoute } from "astro";

export const prerender = true;

interface BlogModule {
  url?: string;
  frontmatter: {
    title: string;
    description?: string;
    date?: string;
    tags?: string[];
    password?: string;
  };
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function normalizeUrl(site: URL, pathname: string): string {
  const withSlash = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return new URL(withSlash, site).href;
}

export const GET: APIRoute = async ({ site }) => {
  const baseUrl = site ?? new URL("https://motherfuckinggenius.dev");
  const feedUrl = new URL("/feed.xml", baseUrl).href;

  const modules = Object.values(
    import.meta.glob<BlogModule>("./blog/*.{md,mdx}", { eager: true }),
  );

  const posts = modules
    .filter((post) => post.url && !post.frontmatter.password)
    .sort((a, b) => {
      const timeA = a.frontmatter.date ? new Date(a.frontmatter.date).getTime() : 0;
      const timeB = b.frontmatter.date ? new Date(b.frontmatter.date).getTime() : 0;
      return timeB - timeA;
    });

  const lastBuildDate =
    posts[0]?.frontmatter.date
      ? new Date(posts[0].frontmatter.date).toUTCString()
      : new Date().toUTCString();

  const itemsXml = posts
    .map((post) => {
      const link = normalizeUrl(baseUrl, post.url!);
      const title = escapeXml(post.frontmatter.title || "Untitled");
      const description = escapeXml(post.frontmatter.description || "");
      const pubDate = post.frontmatter.date
        ? new Date(post.frontmatter.date).toUTCString()
        : lastBuildDate;
      const categories = (post.frontmatter.tags || [])
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join("\n");

      return [
        "    <item>",
        `      <title>${title}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        "      <author>therohitpatwa@gmail.com (Rohit Patwa)</author>",
        description ? `      <description>${description}</description>` : "",
        categories,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Rohit Patwa | Blog</title>
    <link>${escapeXml(new URL("/blogs/", baseUrl).href)}</link>
    <description>Thoughts, tutorials, and insights on engineering, systems, Java, SEO, and programming by Rohit Patwa.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(rssXml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
};
