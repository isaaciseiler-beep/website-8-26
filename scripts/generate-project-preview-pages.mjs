import { WRITING_OPEN, writingIndexMarkdown } from "../src/lib/writing.mjs";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { build } from "esbuild";
import { ABOUT_PHOTO, PORTRAIT, PROFILE_BIO, PROFILE_SUMMARY, PROFILE_UPDATED, llmsText, personNode } from "../src/lib/siteIdentity.mjs";
import { agentGuideMarkdown } from "../src/lib/agentGuide.mjs";
import { openApi } from "../src/lib/openApi.mjs";
import { SITE_CARD_ENTRY, SITE_CARDS, SITE_ESSAY } from "../src/lib/siteCard.mjs";
import { PLAIN_TEXT, TERMINAL, WHOLE_SITE_LINE, SKILL_FILE, apps, mcpCommands, mcpTools, endpoints, API_EXAMPLE, LIMITS, MCP_URL, skill, skillCommands, ANY_AGENT, skillIndex, terminalMarkdown, wholeSite } from "../src/lib/agentPages.mjs";
import {
  CONTACT_EMAIL,
  INDEX_CSV,
  PREVIEW_IMAGE,
  SAME_AS,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  aiCrawlerAgents,
  priorityImages,
  projectPriorityOrder,
  projectSeo,
  projectYear,
  redirectTargets,
  rssProjectIds,
  topLevelPages,
} from "./seo-data.mjs";

const root = process.cwd();
// The pages' own content, so the plain HTML says what the visible page says.
const bundle = await build({
  stdin: { contents: `export * from "@/pages/home/homeContent"; export { musicAlbums } from "@/lib/musicAlbums"; export { albums, coverFor } from "@/lib/photoAlbums"; export { projectItems } from "@/lib/siteContent"; export { photoStart, photoWidth } from "@/lib/photoSize"; export * as aiIndex from "@/lib/aiIndexFindings";`, resolveDir: root, loader: "ts" },
  alias: { "@": path.join(root, "src") }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "error",
});
const { aiIndex, albums, coverFor, photoStart, photoWidth, projectItems, homeProjects, honors, education, musicAlbums, roles } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString("base64")}`);
const siteContentPath = path.join(root, "src/lib/siteContent.ts");
const publicDir = path.join(root, "public");
const distDir = path.join(root, "dist");
const distIndexPath = path.join(distDir, "index.html");
const buildHasDist = fs.existsSync(distIndexPath);
const baseDistHtml = buildHasDist ? fs.readFileSync(distIndexPath, "utf8") : "";

const sourceText = fs.readFileSync(siteContentPath, "utf8");
const sourceFile = ts.createSourceFile(
  siteContentPath,
  sourceText,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.TS,
);

const stringConstants = new Map();
const objectConstants = new Map();
let projects = [];

const textOf = (node) => node.getText(sourceFile);

const readPropertyName = (name) => {
  if (ts.isIdentifier(name) || ts.isStringLiteralLike(name)) return name.text;
  return null;
};

const readStringLike = (node) => {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNoSubstitutionTemplateLiteral(node)) return node.text;

  if (ts.isTemplateExpression(node)) {
    let value = node.head.text;
    for (const span of node.templateSpans) {
      const expressionValue = evaluateExpression(span.expression);
      if (typeof expressionValue !== "string") return null;
      value += expressionValue + span.literal.text;
    }
    return value;
  }

  if (ts.isIdentifier(node)) {
    return stringConstants.get(node.text) ?? null;
  }

  return null;
};

const evaluateObjectLiteral = (node) => {
  const object = {};

  for (const entry of node.properties) {
    if (!ts.isPropertyAssignment(entry)) continue;
    const key = readPropertyName(entry.name);
    if (!key) continue;
    object[key] = evaluateExpression(entry.initializer);
  }

  return object;
};

function evaluateExpression(node) {
  const stringValue = readStringLike(node);
  if (stringValue !== null) return stringValue;

  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false;

  if (ts.isArrayLiteralExpression(node)) {
    return node.elements.map((element) => evaluateExpression(element));
  }

  if (ts.isObjectLiteralExpression(node)) {
    return evaluateObjectLiteral(node);
  }

  if (ts.isPropertyAccessExpression(node)) {
    const container = objectConstants.get(textOf(node.expression));
    if (container && Object.prototype.hasOwnProperty.call(container, node.name.text)) {
      return container[node.name.text];
    }
  }

  return null;
}

const visitForConstants = (node) => {
  if (
    ts.isVariableDeclaration(node) &&
    ts.isIdentifier(node.name) &&
    node.initializer
  ) {
    const stringValue = readStringLike(node.initializer);
    if (stringValue !== null) {
      stringConstants.set(node.name.text, stringValue);
    }

    if (ts.isObjectLiteralExpression(node.initializer)) {
      objectConstants.set(node.name.text, evaluateObjectLiteral(node.initializer));
    }
  }

  ts.forEachChild(node, visitForConstants);
};

const visitForProjects = (node) => {
  if (
    ts.isVariableDeclaration(node) &&
    ts.isIdentifier(node.name) &&
    node.name.text === "projectItems" &&
    node.initializer &&
    ts.isArrayLiteralExpression(node.initializer)
  ) {
    projects = node.initializer.elements
      .filter(ts.isObjectLiteralExpression)
      .map((projectNode) => evaluateObjectLiteral(projectNode))
      .filter((project) => project.id && project.title && project.summary && project.image);
  }

  ts.forEachChild(node, visitForProjects);
};

visitForConstants(sourceFile);
visitForProjects(sourceFile);

if (projects.length === 0) {
  throw new Error("No SEO project pages were generated because no projects were found.");
}

const escapeHtml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const escapeXml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

const absoluteUrl = (url) => new URL(url, SITE_URL).toString();

const localPublicPathFor = (url) => {
  if (/^https?:\/\//i.test(url)) {
    const parsed = new URL(url);
    if (parsed.origin !== SITE_URL) return null;
    url = parsed.pathname;
  }

  if (!url.startsWith("/")) return null;
  const normalized = path.normalize(decodeURIComponent(url).replace(/^\/+/, ""));
  if (normalized.startsWith("..")) return null;
  return path.join(publicDir, normalized);
};

const imageTypeFor = (url) => {
  const extension = new URL(url, SITE_URL).pathname.split(".").pop()?.toLowerCase();
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  if (extension === "gif") return "image/gif";
  if (extension === "webp") return "image/webp";
  if (extension === "svg") return "image/svg+xml";
  return "image/png";
};

const jpegDimensions = (buffer) => {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + length;
  }
  return null;
};

const imageDimensionsFor = (url) => {
  const filePath = localPublicPathFor(url);
  if (!filePath || !fs.existsSync(filePath)) return null;
  const buffer = fs.readFileSync(filePath);

  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    return jpegDimensions(buffer);
  }

  return null;
};

const normalizeImage = (image, fallbackAlt) => {
  const source = typeof image === "string" ? { url: image } : image;
  const dimensions = imageDimensionsFor(source.url);
  const absolute = absoluteUrl(source.url);

  return {
    url: absolute,
    width: source.width ?? dimensions?.width ?? 1200,
    height: source.height ?? dimensions?.height ?? 630,
    type: source.type ?? imageTypeFor(absolute),
    alt: source.alt ?? fallbackAlt,
  };
};

const projectLinkPath = (project) => `/projects/${project.id}`;
const projectUrl = (project) => absoluteUrl(projectLinkPath(project));

const projectPrimaryImage = (project) => {
  const override = projectSeo[project.id]?.image;
  const image = override ?? project.image;
  return normalizeImage(image, project.imageAlt ?? `${project.title} preview image`);
};

const textList = (values) =>
  values
    .flat()
    .filter((value) => typeof value === "string" && value.trim())
    .map((value) => value.trim());

const sectionLinks = (project) =>
  (project.sections ?? [])
    .flatMap((section) => section.links ?? [])
    .filter((link) => link.href && link.label)
    .map((link) => ({ ...link, href: absoluteUrl(link.href) }));

const projectKeywords = (project) =>
  textList([
    ...(projectSeo[project.id]?.keywords ?? []),
    ...(projectSeo[project.id]?.about ?? []),
  ]);

/** The index has its own page, so its sections come from the same findings that page draws. */
const aiIndexSections = ({ sections }) => {
  const { HEADINGS, budgets, counts, gaps, leader, method, missing, money, ranked, recommendations, score, stats } = aiIndex;
  return [
    { ...sections[0], stats },
    { heading: HEADINGS[1], paragraphs: ["Scores are out of 100, from August 2025."], table: { columns: ["Rank", "Government", "Score", "Annual budget"], rows: ranked.map((state) => [state.rank, state.state, score(state.compositeScore), money(state.budgetBillions)]) } },
    { heading: HEADINGS[2], stats: counts.map(({ label, count }) => ({ label, value: String(count) })) },
    { heading: HEADINGS[3], paragraphs: [missing], stats: gaps },
    { heading: HEADINGS[4], paragraphs: [`Smaller governments can still score well. ${leader.state} came sixth with a budget of ${money(leader.budgetBillions)}.`], stats: budgets },
    { heading: HEADINGS[5], bullets: recommendations.map(([title, text]) => `${title}. ${text}`) },
    { heading: HEADINGS[6], paragraphs: method, links: sections.find((section) => section.links).links },
  ];
};

/** Rows that open on the page are a plain table everywhere else. */
const withTable = (section) => section.rows ? { ...section, table: { columns: section.rows.columns, rows: section.rows.items.map(({ name, text }) => [name, text]) } } : section;

const enrichedProject = (project) => {
  const override = projectSeo[project.id] ?? {};
  return {
    ...project,
    sections: project.id === "artificial-intelligence-in-state-government-index" ? aiIndexSections(project) : project.sections.map(withTable),
    seoTitle: override.title ?? `${project.title} | Isaac Seiler`,
    seoDescription: override.description ?? project.summary,
    seoImage: projectPrimaryImage(project),
    keywords: projectKeywords(project),
    about: override.about ?? [project.source, "Isaac Seiler project"],
  };
};

const unique = (values) => [...new Set(values)];
const originalProjectOrder = new Map(projects.map((project, index) => [project.id, index]));

const projectRank = (project) => {
  const index = projectPriorityOrder.indexOf(project.id);
  return index === -1 ? projectPriorityOrder.length + (originalProjectOrder.get(project.id) ?? 0) : index;
};

const enrichedProjects = projects
  .filter((project) => projectPriorityOrder.includes(project.id))
  .map(enrichedProject)
  .sort((a, b) => projectRank(a) - projectRank(b));
const projectById = new Map(enrichedProjects.map((project) => [project.id, project]));

const priorityImageObjects = priorityImages.map((image, index) => {
  const normalized = normalizeImage(image, image.alt);
  return {
    ...image,
    position: index + 1,
    ...normalized,
    pageUrl: absoluteUrl(image.page),
  };
});

const siteCards = Object.values(SITE_CARDS);
const listedPages = topLevelPages.filter((page) => !page.hidden);
const topPageByPath = new Map(topLevelPages.map((page) => [page.path, page]));

const breadcrumbFor = (items) => ({
  "@type": "BreadcrumbList",
  "@id": `${absoluteUrl(items.at(-1)?.path ?? "/")}#breadcrumb`,
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.path),
  })),
});

const globalGraph = (photos) => [
  {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: ["Isaac Seiler portfolio", "Isaac Seiler work"],
    description: SITE_DESCRIPTION,
    inLanguage: "en-US",
    publisher: { "@id": `${SITE_URL}/#person` },
    hasPart: listedPages.map((page) => ({ "@id": `${absoluteUrl(page.path)}#webpage` })),
  },
  personNode(SAME_AS, photos),
];

const imageObjectFor = (image) => ({
  "@type": "ImageObject",
  "@id": `${image.url}#image`,
  url: image.url,
  contentUrl: image.url,
  thumbnailUrl: image.url,
  width: image.width,
  height: image.height,
  encodingFormat: image.type,
  name: image.title ?? image.alt,
  caption: image.caption ?? image.alt,
  representativeOfPage: image.position <= 6,
});

/** About's four photos. Who took them isn't known, so nothing here says. */
const portraits = [ABOUT_PHOTO].map(({ src, alt }, index) => ({ ...normalizeImage({ url: src, alt }), title: "Isaac Seiler", caption: alt, position: index + 1 }));
const portraitNode = (image, page) => ({ ...imageObjectFor(image), representativeOfPage: image.position === 1, creditText: "Courtesy of Isaac Seiler", about: { "@id": `${SITE_URL}/#person` }, mainEntityOfPage: { "@id": `${absoluteUrl(page)}#webpage` } });

const ownPortrait = { ...normalizeImage({ url: PORTRAIT.src, alt: PORTRAIT.alt }), title: "Isaac Seiler", caption: PORTRAIT.alt, position: 1 };

const projectStructuredData = (project) => ({
  "@context": "https://schema.org",
  "@graph": [
    ...globalGraph(),
    breadcrumbFor([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
      { name: project.title, path: projectLinkPath(project) },
    ]),
    imageObjectFor({
      ...project.seoImage,
      title: project.title,
      caption: project.seoDescription,
      position: 1,
    }),
    {
      "@type": "CreativeWork",
      "@id": `${projectUrl(project)}#creativework`,
      url: projectUrl(project),
      name: project.title,
      headline: project.title,
      description: project.seoDescription,
      image: {
        "@id": `${project.seoImage.url}#image`,
      },
      thumbnailUrl: project.seoImage.url,
      dateCreated: projectYear(project.year),
      ...projectSeo[project.id]?.schema,
      author: { "@id": `${SITE_URL}/#person` },
      creator: { "@id": `${SITE_URL}/#person` },
      keywords: project.keywords.join(", "),
      about: project.about.map((name) => ({ "@type": "Thing", name })),
      mainEntityOfPage: `${projectUrl(project)}#webpage`,
      citation: sectionLinks(project).map((link) => ({ "@type": "CreativeWork", name: link.label, url: link.href })),
      isAccessibleForFree: true,
    },
    {
      "@type": "WebPage",
      "@id": `${projectUrl(project)}#webpage`,
      url: projectUrl(project),
      name: project.seoTitle,
      description: project.seoDescription,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${projectUrl(project)}#creativework` },
      mainEntity: { "@id": `${projectUrl(project)}#creativework` },
      primaryImageOfPage: { "@id": `${project.seoImage.url}#image` },
      thumbnailUrl: project.seoImage.url,
      significantLink: unique([
        absoluteUrl("/work"),
        ...sectionLinks(project).map((link) => link.href),
      ]),
      breadcrumb: { "@id": `${projectUrl(project)}#breadcrumb` },
    },
  ],
});

const projectsPageStructuredData = () => ({
  "@context": "https://schema.org",
  "@graph": [
    ...globalGraph(),
    breadcrumbFor([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
    ]),
    {
      "@type": "CollectionPage",
      "@id": `${absoluteUrl("/work")}#webpage`,
      url: absoluteUrl("/work"),
      name: "Work by Isaac Seiler",
      description: topPageByPath.get("/work").description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#person` },
      hasPart: enrichedProjects.map((project) => ({ "@id": `${projectUrl(project)}#webpage` })),
      mainEntity: {
        "@type": "ItemList",
        name: "Isaac Seiler work archive",
        itemListElement: enrichedProjects.map((project, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@id": `${projectUrl(project)}#creativework`,
            "@type": "CreativeWork",
            name: project.title,
            url: projectUrl(project),
            image: project.seoImage.url,
            description: project.seoDescription,
          },
        })),
      },
    },
  ],
});

const pageStructuredData = (page) => {
  const image = normalizeImage(page.image ?? PREVIEW_IMAGE, `${page.navTitle} preview image`);
  const graph = [
    ...globalGraph(page.path === "/about" ? [ABOUT_PHOTO.src] : undefined),
    breadcrumbFor(
      page.path === "/"
        ? [{ name: "Home", path: "/" }]
        : [
            { name: "Home", path: "/" },
            { name: page.navTitle, path: page.path },
          ],
    ),
    {
      "@type": page.path === "/about" ? "ProfilePage" : "WebPage",
      "@id": `${absoluteUrl(page.path)}#webpage`,
      url: absoluteUrl(page.path),
      name: page.title,
      description: page.description,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: { "@id": `${SITE_URL}/#person` },
      ...(page.path === "/about" ? { mainEntity: { "@id": `${SITE_URL}/#person` }, dateModified: PROFILE_UPDATED } : {}),
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: image.url,
        width: image.width,
        height: image.height,
      },
      significantLink: listedPages
        .filter((candidate) => candidate.path !== page.path)
        .map((candidate) => absoluteUrl(candidate.path)),
    },
  ];

  if (page.path === "/portrait") graph.push({ ...portraitNode(ownPortrait, page.path), creditText: PORTRAIT.credit, creator: { "@type": "Organization", name: PORTRAIT.credit }, copyrightNotice: `© 2025 ${PORTRAIT.credit}` });
  if (page.path === "/about") graph.push(...portraits.map((image) => portraitNode(image, page.path)));

  if (page.path === "/") {
    graph.push({
      "@type": "ItemList",
      name: "Records Isaac Seiler likes",
      itemListElement: musicAlbums.map(({ album, artist }, index) => ({
        "@type": "ListItem", position: index + 1,
        item: { "@type": "MusicAlbum", name: album, byArtist: { "@type": "MusicGroup", name: artist } },
      })),
    });
  }

  return { "@context": "https://schema.org", "@graph": graph };
};

const setTitle = (html, title) =>
  html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`);

const setMeta = (html, selector, value) => {
  const escapedValue = escapeHtml(value);
  const expression = new RegExp(`(<meta\\s+${selector}\\s+content=")[^"]*(" ?/?>)`);
  if (expression.test(html)) return html.replace(expression, (_, before, after) => `${before}${escapedValue}${after}`);
  return html.replace("</head>", `    <meta ${selector} content="${escapedValue}" />\n  </head>`);
};

const setMetaByName = (html, name, value) => setMeta(html, `name="${name}"`, value);
const setMetaByProperty = (html, property, value) => setMeta(html, `property="${property}"`, value);
const setMetaByItemprop = (html, itemprop, value) => setMeta(html, `itemprop="${itemprop}"`, value);

const setLink = (html, rel, value, attrs = "") => {
  const escapedValue = escapeHtml(value);
  const expression = new RegExp(`(<link\\s+rel="${rel}"[^>]*href=")[^"]*("[^>]*>)`);
  if (expression.test(html)) return html.replace(expression, (_, before, after) => `${before}${escapedValue}${after}`);
  return html.replace("</head>", `    <link rel="${rel}" href="${escapedValue}"${attrs} />\n  </head>`);
};

const removeJsonLd = (html) =>
  html.replace(/\s*<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g, "");

const insertJsonLd = (html, data) =>
  html.replace(
    "</head>",
    `    <script type="application/ld+json" data-site-structured-data>${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>\n  </head>`,
  );

const applyHead = (html, route) => {
  // What a shared link shows. The plain photo goes in the structured data and the sitemaps.
  const image = normalizeImage(route.card ?? PREVIEW_IMAGE, SITE_NAME);
  let nextHtml = removeJsonLd(html);
  nextHtml = setTitle(nextHtml, route.title);
  nextHtml = setLink(nextHtml, "canonical", absoluteUrl(route.path));
  nextHtml = setLink(nextHtml, "image_src", image.url);
  const markdownUrl = absoluteUrl(`${route.path === "/" ? "/index" : route.path}.md`);
  nextHtml = nextHtml.replace(/\s*<link rel="alternate" type="text\/markdown" href[^>]*>/g, "")
    .replace("</head>", `    <link rel="alternate" type="text/markdown" href="${escapeHtml(markdownUrl)}" />\n  </head>`);
  nextHtml = setMetaByName(nextHtml, "description", route.description);
  nextHtml = setMetaByName(nextHtml, "keywords", route.keywords.join(", "));
  for (const bot of ["robots", "googlebot", "bingbot"]) nextHtml = setMetaByName(nextHtml, bot, route.robots ?? "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
  nextHtml = setMetaByProperty(nextHtml, "og:title", route.shareTitle ?? route.title);
  nextHtml = setMetaByProperty(nextHtml, "og:description", route.description);
  nextHtml = setMetaByProperty(nextHtml, "og:type", route.ogType ?? "website");
  nextHtml = setMetaByProperty(nextHtml, "og:url", absoluteUrl(route.path));
  nextHtml = setMetaByProperty(nextHtml, "og:site_name", SITE_NAME);
  nextHtml = setMetaByProperty(nextHtml, "og:image", image.url);
  nextHtml = setMetaByProperty(nextHtml, "og:image:url", image.url);
  nextHtml = setMetaByProperty(nextHtml, "og:image:secure_url", image.url);
  nextHtml = setMetaByProperty(nextHtml, "og:image:type", image.type);
  nextHtml = setMetaByProperty(nextHtml, "og:image:width", String(image.width));
  nextHtml = setMetaByProperty(nextHtml, "og:image:height", String(image.height));
  nextHtml = setMetaByProperty(nextHtml, "og:image:alt", image.alt);
  nextHtml = setMetaByName(nextHtml, "twitter:card", "summary_large_image");
  nextHtml = setMetaByName(nextHtml, "twitter:title", route.shareTitle ?? route.title);
  nextHtml = setMetaByName(nextHtml, "twitter:description", route.description);
  nextHtml = setMetaByName(nextHtml, "twitter:image", image.url);
  nextHtml = setMetaByName(nextHtml, "twitter:image:alt", image.alt);
  nextHtml = setMetaByItemprop(nextHtml, "name", route.title);
  nextHtml = setMetaByItemprop(nextHtml, "description", route.description);
  nextHtml = setMetaByItemprop(nextHtml, "image", image.url);
  if (route.ogType === "article") {
    nextHtml = setMetaByProperty(nextHtml, "article:author", SITE_NAME);
    nextHtml = setMetaByProperty(nextHtml, "article:section", route.section ?? "Work");
    nextHtml = setMetaByProperty(nextHtml, "article:published_time", route.year ? `${route.year}-01-01` : "");
  }
  return insertEarlyPictures(insertJsonLd(nextHtml, route.structuredData), route.path);
};

/** Asks for the first pictures while the site's code is still on its way. The order of the albums is picked here too, so they are the right ones. */
const START = `const start=([address,share,most,widths,end])=>{const link=document.createElement("link");link.rel="preload";link.as="image";link.fetchPriority="high";link.href=share?address+(${photoWidth})(share,innerWidth,devicePixelRatio,most,widths)+(end||""):address;document.head.append(link)};`;
const pictures = (images, place) => images.map((image) => photoStart(image, place)).map((picture) => picture && [picture.address, picture.share, picture.most, picture.widths, picture.end]);
const early = {
  "/": () => {
    // A picture that is already small is asked for as it is.
    const { image } = homeProjects[0];
    const first = pictures([image], "card")[0] ?? (image.endsWith(".avif") && [image]);
    // Several other addresses are served this same file.
    return first && `if(location.pathname==="/"){${START}start(${JSON.stringify(first)})}`;
  },
  "/photos": () => {
    const covers = pictures(albums.map(coverFor), "cover").map((picture, index) => [albums[index].folder, picture]);
    return `{${START}const covers=${JSON.stringify(covers)};for(let i=covers.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[covers[i],covers[j]]=[covers[j],covers[i]]}window.albumOrder=covers.map(([folder])=>folder);if(!location.search.includes("album="))covers.slice(0,innerWidth<768?4:3).forEach(([,picture])=>picture&&start(picture))}`;
  },
};
/** A project page opens on its main picture, at the address the page itself will ask for. */
const earlyProject = (routePath) => {
  const image = projectItems.find((item) => `/projects/${item.id}` === routePath)?.image;
  if (!image) return "";
  return `{${START}start(${JSON.stringify(pictures([image], "card")[0] ?? [image])})}`;
};
const insertEarlyPictures = (html, routePath) => {
  const script = early[routePath]?.() ?? earlyProject(routePath);
  return script ? html.replace('<script type="module"', () => `<script>${script.replaceAll("</", "<\\/")}</script>\n    <script type="module"`) : html;
};

const renderNav = () => `
      <nav aria-label="Primary">
        ${listedPages
          .filter((page) => !page.offMenu)
          .map(
            (page) =>
              `<a href="${escapeHtml(page.path)}" title="${escapeHtml(page.sitelinkDescription ?? page.description)}">${escapeHtml(page.navTitle)}</a>`,
          )
          .join("\n        ")}
        ${[PLAIN_TEXT, TERMINAL].map((page) => `<a href="${page.file ?? page.path}" title="${escapeHtml(page.description)}">${escapeHtml(page.about)}</a>`).join("\n        ")}
      </nav>`;

const renderProjectSummary = (project) => `
        <article>
          <h3><a href="${escapeHtml(projectLinkPath(project))}">${escapeHtml(project.title)}</a></h3>
          <img src="${escapeHtml(htmlImageSrc(project.seoImage.url))}" alt="${escapeHtml(project.seoImage.alt)}" width="${project.seoImage.width}" height="${project.seoImage.height}" loading="lazy" decoding="async" />
          <p>${escapeHtml(project.seoDescription)}</p>
        </article>`;

const renderSiteEntry = () => `
        <article>
          <h3><a href="${SITE_CARD_ENTRY.href}">${escapeHtml(SITE_CARD_ENTRY.title)}</a></h3>
          <p>${escapeHtml(topPageByPath.get(SITE_CARD_ENTRY.href).description)}</p>
        </article>`;

const projectPaths = new Set(enrichedProjects.map(projectLinkPath));
const renderLines = (lines) => `<ul>${lines.map(({ name, full, detail, years, href }) => {
  const place = escapeHtml(full ?? name);
  return `<li>${projectPaths.has(href) ? `<a href="${href}">${place}</a>` : place}${detail ? `, ${escapeHtml(detail)}` : ""}${years ? `, ${years}` : ""}</li>`;
}).join("")}</ul>`;
const renderBio = () => PROFILE_BIO.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n      ");
const renderPortraits = () => portraits.map(({ url, alt, width, height }) => `<a href="/"><img src="${htmlImageSrc(url)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" decoding="async" /></a>`).join("\n      ");
const renderResume = () => `<h2>Experience</h2>${renderLines(roles)}
      <h2>Education</h2>${renderLines(education)}
      <h2>Honors</h2>${renderLines(honors)}`;
const renderContact = () => `<p><a href="mailto:${CONTACT_EMAIL}">Email Isaac</a> · <a href="${SAME_AS[0]}">LinkedIn</a> · <a href="${SAME_AS[2]}">GitHub</a></p>`;
const renderRecords = () => `<ul>${musicAlbums.map(({ album, artist }) => `<li>${escapeHtml(album)}, ${escapeHtml(artist)}</li>`).join("")}</ul>`;
const renderAlbums = () => `<ul>${albums.map(({ folder, location, photos }) => `<li><a href="/photos?album=${encodeURIComponent(folder)}">${escapeHtml(location)}</a>, ${photos.length} photographs</li>`).join("")}</ul>`;

const renderHomepageFallback = () => `
    <main>
      ${renderNav()}
      <h1>Isaac Seiler</h1>
      <h2>Work</h2>
      ${renderSiteEntry()}${homeProjects.map(({ key }) => projectById.get(key)).filter(Boolean).map(renderProjectSummary).join("")}
      <p><a href="/work">Projects</a></p>
      <h2>About</h2>
      ${renderBio()}
      <h2>Photos</h2>
      <p>${albums.length} albums: ${albums.map(({ location }) => escapeHtml(location)).join(", ")}. <a href="/photos">All albums</a></p>
      <h2>Music</h2>
      ${renderRecords()}
      ${renderContact()}
    </main>`;

const renderProjectsFallback = () => `
    <main>
      ${renderNav()}
      <h1>Work by Isaac Seiler</h1>
      <p>${escapeHtml(topPageByPath.get("/work").description)}</p>
      ${renderSiteEntry()}${enrichedProjects.map(renderProjectSummary).join("")}
    </main>`;

const renderProjectFallback = (project) => `
    <main>
      ${renderNav()}
      <p><a href="/work">All Work</a></p>
      <article>
        <h1>${escapeHtml(project.title)}</h1>
        <p>${escapeHtml(project.seoDescription)}</p>
        <p>By Isaac Seiler, ${projectYear(project.year)}</p>
        <img src="${escapeHtml(htmlImageSrc(project.seoImage.url))}" alt="${escapeHtml(project.seoImage.alt)}" width="${project.seoImage.width}" height="${project.seoImage.height}" loading="lazy" decoding="async" />
        ${project.lead ? `<p>${escapeHtml(project.lead)}</p>` : ""}
        ${(project.sections ?? [])
          .map(
            (section) => `
        <section>
          ${section.hideHeading ? "" : `<h2>${escapeHtml(section.heading)}</h2>`}
          ${section.pullQuote ? `<blockquote><p>“${escapeHtml(section.pullQuote)}”</p>${section.quoteBy ? `<footer>${escapeHtml(section.quoteBy)}</footer>` : ""}</blockquote>` : ""}
          ${(section.paragraphs ?? []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
          ${section.table ? `<table><thead><tr>${section.table.columns.map((name) => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${section.table.rows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""}
          ${section.stats?.length ? `<dl>${section.stats.map(stat => `<div><dt>${escapeHtml(stat.label)}</dt><dd>${escapeHtml(stat.value)}</dd></div>`).join("")}</dl>` : ""}
          ${
            section.bullets?.length
              ? `<ul>${section.bullets.map((bullet) => `<li>${escapeHtml(bullet)}</li>`).join("")}</ul>`
              : ""
          }
          ${
            section.links?.length
              ? `<ul>${section.links.map((link) => `<li><a href="${escapeHtml(link.href)}">${escapeHtml(link.label)}</a></li>`).join("")}</ul>`
              : ""
          }
        </section>`,
          )
          .join("")}
      </article>
    </main>`;

const renderPageFallback = (page) => {
  if (page.path === "/") return renderHomepageFallback();
  if (page.path === "/work") return renderProjectsFallback();
  const body = {
    "/about": () => `<h1>About Isaac Seiler</h1>
      ${renderPortraits()}
      ${renderBio()}
      ${renderResume()}
      ${renderContact()}`,
    "/portrait": () => `<h1><a href="/">Isaac Seiler</a></h1><a href="/"><img src="${PORTRAIT.src}" alt="${escapeHtml(PORTRAIT.alt)}" width="${ownPortrait.width}" height="${ownPortrait.height}" /></a><p>Photo by ${PORTRAIT.credit}</p>`,
    "/photos": () => `<h1>Photos</h1><p>${escapeHtml(page.description)}</p>${renderAlbums()}`,
    "/site-card": () => `<h1>${SITE_ESSAY.length ? escapeHtml(SITE_CARD_ENTRY.title) : "Site card"}</h1>${SITE_ESSAY.map(text => `<p>${escapeHtml(text)}</p>`).join("")}${siteCards.map(({ title, text }) => `<h2>${escapeHtml(title)}</h2><p>${escapeHtml(text)}</p>`).join("")}<p><a href="/portrait">Portrait</a></p>`,
    "/writing": () => "<h1>Writing</h1><p>Coming soon</p>",
  }[page.path];
  return `
    <main>
      ${renderNav()}
      ${body()}
    </main>`;
};

const replaceRoot = (html, fallback) =>
  html.replace(
    '<div id="root"></div>',
    // Crawlers that skip JavaScript read this as ordinary page text. Browsers hide it before the
    // first paint (see the script in index.html), and React replaces it, so it never flashes.
    `<div id="root"><div data-static-page>${fallback}</div></div>`,
  );

const htmlImageSrc = (url) => {
  const parsed = new URL(url, SITE_URL);
  return parsed.origin === SITE_URL ? parsed.pathname : parsed.toString();
};

const routeForPage = (page) => ({
  ...page,
  image: normalizeImage(page.image ?? PREVIEW_IMAGE, `${page.navTitle} preview image`),
  keywords: page.keywords ?? [],
  structuredData: page.path === "/work" ? projectsPageStructuredData() : pageStructuredData(page),
});

const routeForProject = (project) => ({
  path: projectLinkPath(project),
  navTitle: project.title,
  title: project.seoTitle,
  description: project.seoDescription,
  keywords: project.keywords,
  card: projectSeo[project.id]?.card,
  ogType: "website",
  section: project.source,
  year: project.year,
  structuredData: projectStructuredData(project),
});

const writeDistRoute = (route, fallback) => {
  if (!buildHasDist) return;

  const html = replaceRoot(applyHead(baseDistHtml, route), fallback);
  const routePath = route.path === "/" ? distIndexPath : path.join(distDir, route.path, "index.html");
  fs.mkdirSync(path.dirname(routePath), { recursive: true });
  fs.writeFileSync(routePath, html);
};

const sitemapImage = (image) => `
    <image:image>
      <image:loc>${escapeXml(image.url)}</image:loc>
      <image:title>${escapeXml(image.title ?? image.alt)}</image:title>
      <image:caption>${escapeXml(image.caption ?? image.alt)}</image:caption>
    </image:image>`;

const urlEntry = ({ loc, changefreq, priority, images = [] }) => `
  <url>
    <loc>${escapeXml(loc)}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>${images.map(sitemapImage).join("")}
  </url>`;

const sitemapXml = () => {
  const pageEntries = listedPages.map((page) => {
    const image = normalizeImage(page.image ?? PREVIEW_IMAGE, `${page.navTitle} preview image`);
    const images = page.path === "/" ? priorityImageObjects : page.path === "/about" ? portraits : [{ ...image, title: page.navTitle, caption: page.description }];
    return urlEntry({
      loc: absoluteUrl(page.path),
      changefreq: page.changefreq,
      priority: page.priority,
      images,
    });
  });

  const projectEntries = enrichedProjects.map((project) =>
    urlEntry({
      loc: projectUrl(project),
      changefreq: "monthly",
      priority: project.id === "fulbright-focus-group-sponsored-by-openai" ? "0.92" : "0.78",
      images: [
        {
          ...project.seoImage,
          title: project.title,
          caption: project.seoDescription,
        },
      ],
    }),
  );

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${[...pageEntries, ...projectEntries].join("")}
</urlset>
`;
};

const imageSitemapXml = () => {
  const entries = new Map();
  const addEntry = (entry) => {
    if (!entries.has(entry.loc)) entries.set(entry.loc, entry);
  };

  addEntry({ loc: absoluteUrl("/about"), changefreq: "monthly", priority: "1.0", images: portraits });

  priorityImageObjects.forEach((image) => {
    addEntry({
      loc: image.pageUrl,
      changefreq: "weekly",
      priority: image.position === 1 ? "1.0" : "0.90",
      images: [image],
    });
  });

  enrichedProjects.forEach((project) => {
    addEntry({
      loc: projectUrl(project),
      changefreq: "monthly",
      priority: project.id === "fulbright-focus-group-sponsored-by-openai" ? "0.92" : "0.76",
      images: [
        {
          ...project.seoImage,
          title: project.title,
          caption: project.seoDescription,
        },
      ],
    });
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${Array.from(entries.values()).map(urlEntry).join("")}
</urlset>
`;
};

const robotsTxt = () => `# Every search engine and AI tool is welcome. These are named so the choice is explicit.
${[...aiCrawlerAgents, "*"].map((agent) => `User-agent: ${agent}`).join("\n")}
Allow: /
Allow: /api/public/
Allow: /api/public-content
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
Sitemap: ${SITE_URL}/image-sitemap.xml
`;

const rssProjects = rssProjectIds
  .map((id) => projectById.get(id))
  .filter(Boolean)
  .sort((a, b) => b.year.localeCompare(a.year));

const rssFeedXml = () => `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>Work by Isaac Seiler</title>
    <link>${escapeXml(absoluteUrl("/work"))}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-us</language>
    <atom:link href="${escapeXml(absoluteUrl("/feed.xml"))}" rel="self" type="application/rss+xml" />
    ${rssProjects
      .map(
        (project) => `<item>
      <title>${escapeXml(project.title)}</title>
      <link>${escapeXml(projectUrl(project))}</link>
      <guid isPermaLink="true">${escapeXml(projectUrl(project))}</guid>
      <category>${escapeXml(project.source)}</category>
      <description>${escapeXml(project.summary)}</description>
      <media:content url="${escapeXml(project.seoImage.url)}" type="${escapeXml(project.seoImage.type)}" width="${project.seoImage.width}" height="${project.seoImage.height}" medium="image" />
    </item>`,
      )
      .join("\n    ")}
  </channel>
</rss>
`;

const writeGeneratedPublicFile = (relativePath, content) => {
  const publicPath = path.join(publicDir, relativePath);
  fs.mkdirSync(path.dirname(publicPath), { recursive: true });
  fs.writeFileSync(publicPath, content);

  if (buildHasDist) {
    const distPath = path.join(distDir, relativePath);
    fs.mkdirSync(path.dirname(distPath), { recursive: true });
    fs.writeFileSync(distPath, content);
  }
};

writeGeneratedPublicFile("sitemap.xml", sitemapXml());
writeGeneratedPublicFile("image-sitemap.xml", imageSitemapXml());
writeGeneratedPublicFile("robots.txt", robotsTxt());
writeGeneratedPublicFile("feed.xml", rssFeedXml());

// These resources must ship with the build, not depend on Vite's dev middleware.
const markdownLines = (lines) => lines.map(({ name, full, detail, years, href }) => `- ${projectPaths.has(href) ? `[${full ?? name}](${SITE_URL}${href})` : full ?? name}${detail ? `, ${detail}` : ""}${years ? `, ${years}` : ""}`).join("\n");
const profileMarkdown = (canonical) => `# Isaac Seiler\n\nCanonical: ${canonical}\nUpdated: ${PROFILE_UPDATED}\n\n${PROFILE_SUMMARY}\n\n## In Isaac's words\n\n${PROFILE_BIO.join("\n\n")}\n\n## Experience\n\n${markdownLines(roles)}\n\n## Education\n\n${markdownLines(education)}\n\n## Honors\n\n${markdownLines(honors)}\n\n## Photos\n\n${portraits.map(({ url, alt }) => `![${alt}](${url})`).join("\n\n")}\n\n[Work](${SITE_URL}/work) · [LinkedIn](${SAME_AS[0]}) · [Email](mailto:${CONTACT_EMAIL})\n${WHOLE_SITE_LINE}`;
const csvCell = (value) => /[",\n]/.test(value) ? `"${String(value).replaceAll('"', '""')}"` : value;
writeGeneratedPublicFile(INDEX_CSV.slice(1), `${[["Rank", "Government", "Score out of 100", "Annual budget in billions of dollars"], ...aiIndex.ranked.map((state) => [state.rank, state.state, aiIndex.score(state.compositeScore), state.budgetBillions])].map((row) => row.map(csvCell).join(",")).join("\n")}\n`);
writeGeneratedPublicFile("index.md", profileMarkdown(`${SITE_URL}/`));
writeGeneratedPublicFile("about.md", profileMarkdown(`${SITE_URL}/about`));
writeGeneratedPublicFile("photos.md", `# Photos by Isaac Seiler\n\nCanonical: ${SITE_URL}/photos\n\n${topPageByPath.get("/photos").description}\n\n${albums.map(({ folder, location, photos }) => `- [${location}](${SITE_URL}/photos?album=${encodeURIComponent(folder)}), ${photos.length} photographs`).join("\n")}\n${WHOLE_SITE_LINE}`);
writeGeneratedPublicFile("work.md", `# Work by Isaac Seiler\n\nCanonical: ${SITE_URL}/work\n\n${topPageByPath.get("/work").description}\n\n## ${SITE_CARD_ENTRY.title}\n\n${SITE_CARD_ENTRY.year} · Site card\n\n${topPageByPath.get("/site-card").description}\n\n[Full text](${SITE_URL}/site-card.md)\n\n${enrichedProjects.map((project) => `## ${project.title}\n\n${project.year} · ${project.source}\n\n${project.seoDescription}\n\n[Case study](${projectUrl(project)}) · [Full text](${projectUrl(project)}.md)`).join("\n\n")}\n${WHOLE_SITE_LINE}`);
writeGeneratedPublicFile("portrait.md", `# Portrait of Isaac Seiler\n\nCanonical: ${SITE_URL}/portrait\n\n![${PORTRAIT.alt}](${SITE_URL}${PORTRAIT.src})\n\nPhoto by ${PORTRAIT.credit}\n${WHOLE_SITE_LINE}`);
writeGeneratedPublicFile("site-card.md", `# Site card\n\nCanonical: ${SITE_URL}/site-card\n\n${topPageByPath.get("/site-card").description}\n\n${SITE_ESSAY.map(text => `${text}\n\n`).join("")}${siteCards.map(({ title, text }) => `## ${title}\n\n${text}`).join("\n\n")}\n${WHOLE_SITE_LINE}`);
writeGeneratedPublicFile("llms.txt", llmsText(enrichedProjects.map((project) => ({ title: project.title, url: projectUrl(project), description: project.seoDescription }))));
enrichedProjects.forEach((project) => {
  const sections = (project.sections ?? []).map((section) => [
    !section.hideHeading && `## ${section.heading}`,
    section.pullQuote && `> “${section.pullQuote}”${section.quoteBy ? `\n>\n> ${section.quoteBy}` : ""}`,
    ...(section.paragraphs ?? []),
    section.table && [section.table.columns, section.table.columns.map(() => "---"), ...section.table.rows].map((row) => `| ${row.join(" | ")} |`).join("\n"),
    section.bullets?.map((bullet) => `- ${bullet}`).join("\n"),
    section.stats?.map((stat) => `- ${stat.label}: ${stat.value}`).join("\n"),
    section.links?.map((link) => `- [${link.label}](${absoluteUrl(link.href)})`).join("\n"),
  ].filter(Boolean).join("\n\n")).join("\n\n");
  writeGeneratedPublicFile(`projects/${project.id}.md`, `# ${project.title}\n\nCanonical: ${projectUrl(project)}\nYear: ${project.year}\nAuthor: Isaac Seiler\n\n${[project.seoDescription, project.lead, sections].filter(Boolean).join("\n\n")}\n${WHOLE_SITE_LINE}`);
});

// Every page above, joined into one file. It reads what was just written, so it cannot drift from the pages.
const writtenPage = (file) => fs.readFileSync(path.join(publicDir, file), "utf8");
writeGeneratedPublicFile(PLAIN_TEXT.file.slice(1), wholeSite([
  writtenPage("about.md"),
  ...enrichedProjects.map((project) => writtenPage(`projects/${project.id}.md`)),
  writtenPage("portrait.md"),
  writtenPage("photos.md"),
  writtenPage("site-card.md"),
  `# Music\n\nRecords Isaac likes, from the homepage.\n\n${musicAlbums.map(({ album, artist }) => `- ${album}, ${artist}`).join("\n")}`,
  ...(WRITING_OPEN ? [writingIndexMarkdown] : []),
]));
writeGeneratedPublicFile(SKILL_FILE.slice(1), skill);
writeGeneratedPublicFile(".well-known/agent-skills/index.json", `${JSON.stringify(skillIndex(crypto.createHash("sha256").update(skill).digest("hex")), null, 2)}\n`);
writeGeneratedPublicFile("openapi.json", `${JSON.stringify(openApi, null, 2)}\n`);

const agentPage = (page) => ({ ...page, navTitle: page.label, keywords: [], image: PREVIEW_IMAGE });
writeGeneratedPublicFile("agents.md", `# ${TERMINAL.label}\n\n${TERMINAL.description}\n\n${terminalMarkdown}\n${agentGuideMarkdown}`);
const referenceList = (rows) => `<ul>${rows.map(({ name, input, about }) => `<li><code>${escapeHtml(name)}</code> ${escapeHtml(input)} ${escapeHtml(about)}</li>`).join("")}</ul>`;
writeDistRoute(routeForPage(agentPage(TERMINAL)), `<main>${renderNav()}<h1>${TERMINAL.label}</h1><p>${escapeHtml(TERMINAL.description)}</p>${apps.map(({ name, does, href }) => `<h2>${name}</h2><p><a href="${escapeHtml(href)}">${does}</a></p>`).join("")}<h2>Other agents</h2>${[...skillCommands, { name: "Any other agent", command: ANY_AGENT }].map(({ name, command }) => `<h3>${name}</h3><pre>${escapeHtml(command)}</pre>`).join("")}<h2>MCP</h2><pre>${MCP_URL}</pre>${mcpCommands.map(({ command }) => `<pre>${escapeHtml(command)}</pre>`).join("")}${referenceList(mcpTools)}<h2>API</h2><p>No key needed. ${LIMITS}</p><pre>${escapeHtml(API_EXAMPLE.command)}</pre>${referenceList(endpoints)}<p><a href="${SKILL_FILE}">Read the skill</a> · <a href="/openapi.json">API description</a> · <a href="${PLAIN_TEXT.file}">The whole site in one file</a></p></main>`);

topLevelPages.forEach((page) => {
  const route = routeForPage(page);
  writeDistRoute(route, renderPageFallback(page));
});

enrichedProjects.forEach((project) => {
  const route = routeForProject(project);
  writeDistRoute(route, renderProjectFallback(project));
});

// Vercel sends this for any address with no page, with a 404 status, and the site then draws src/pages/NotFound.tsx.
if (buildHasDist) {
  const missing = routeForPage({ path: "/404", navTitle: "Page not found", title: `Page not found | ${SITE_NAME}`, description: "There is no page at this address.", robots: "noindex,follow" });
  const html = replaceRoot(applyHead(baseDistHtml, missing), `<main>${renderNav()}<h1>Page not found</h1></main>`)
    // It stands in for many addresses, so it names none as its own.
    .replace(/\s*<link rel="(?:canonical|alternate" type="text\/markdown" href)[^>]*>/g, (tag) => tag.includes("/404") ? "" : tag);
  fs.writeFileSync(path.join(distDir, "404.html"), html);
}

console.log(`Generated SEO assets for ${topLevelPages.length} top-level routes and ${enrichedProjects.length} project routes.`);
console.log(`Prioritized ${priorityImageObjects.length} image candidates for image search.`);

writeGeneratedPublicFile("writing.md", writingIndexMarkdown);

// The files this version starts from. An open tab compares them with its own (src/lib/siteVersion.ts).
if (buildHasDist) {
  const script = baseDistHtml.match(/<script type="module"[^>]*src="(\/assets\/[^"]+)"/)?.[1];
  const style = baseDistHtml.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+)"/)?.[1];
  if (!script || !style) throw new Error("The built page names no script or stylesheet, so open tabs could never learn of this version.");
  fs.writeFileSync(path.join(distDir, "version.json"), JSON.stringify({ script, style }));
}
