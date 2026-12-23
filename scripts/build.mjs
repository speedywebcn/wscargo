import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SITE_URL,
  about,
  company,
  contacts,
  faqs,
  heroes,
  history,
  links,
  locations,
  nav,
  news,
  serviceCards,
  services,
  ui,
} from "../content/site.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");

function fileHash(file) {
  return crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex").slice(0, 10);
}

let ASSET_VER =
  fileHash(path.join(ROOT, "src/css/site.css")) + fileHash(path.join(ROOT, "src/js/site.js"));
function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function mkdirp(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function write(file, content) {
  mkdirp(path.dirname(file));
  fs.writeFileSync(file, content);
}

function copyDir(src, dest) {
  mkdirp(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

function t(lang, key) {
  return ui[lang][key];
}

function otherLang(lang) {
  return lang === "zh" ? "en" : "zh";
}

function switchPath(pathname, lang) {
  return pathname.replace(/^\/(zh|en)/, `/${otherLang(lang)}`);
}

function picture(srcWebp, alt, extra = "") {
  const [pathPart, query] = srcWebp.split("?");
  const suffix = query ? `?${query}` : "";
  const jpg = pathPart.replace(/\.webp$/, ".jpg") + suffix;
  return `<picture><source srcset="${esc(pathPart + suffix)}" type="image/webp"><img src="${esc(jpg)}" alt="${esc(alt)}" ${extra}></picture>`;
}

function gallery(lang, folder, count, altPrefix) {
  const buttons = [];
  for (let i = 1; i <= count; i += 1) {
    const n = String(i).padStart(2, "0");
    const src = folder.includes("/")
      ? `/assets/${folder}/${n}.webp`
      : `/assets/locations/${folder}/${n}.webp`;
    const thumb = src.replace(/\.webp$/, "-thumb.webp");
    buttons.push(
      `<button type="button" data-full="${src.replace(".webp", ".jpg")}" aria-label="${esc(altPrefix)} ${i}"><img src="${thumb}" alt="${esc(altPrefix)} ${i}" loading="lazy" width="720" height="480"></button>`
    );
  }
  return `<div class="gallery">${buttons.join("")}</div>`;
}

function newsImage(item, index = 1) {
  const n = String(index).padStart(2, "0");
  return `/assets/news/${item.folder}/${n}.webp`;
}

function newsParagraphs(item, lang) {
  const body = lang === "zh" ? item.bodyZh : item.bodyEn;
  return (Array.isArray(body) ? body : String(body).split(/\n\n+/)).map((para) => String(para).trim()).filter(Boolean);
}

function newsCover(item) {
  const covers = {
    "indonesia-southeast-asia-lines": "/assets/hero/hero-jakarta.webp",
    "belt-and-road": "/assets/media/ship.webp",
    "free-trade-zone": "/assets/media/containers.webp",
    "epidemic-materials": "/assets/media/cargo-plane.webp",
    sourcing: "/assets/media/warehouse.webp",
    "cross-border-ecommerce": "/assets/media/containers.webp",
  };
  return versionedAsset(covers[item.slug] || newsImage(item));
}

function locationCover(loc) {
  const covers = {
    guangzhou: "/assets/hero/hero-guangzhou.webp",
    hongkong: "/assets/media/hk-night.webp",
    indonesia: "/assets/hero/hero-jakarta.webp",
  };
  return versionedAsset(covers[loc.folder] || `/assets/locations/${loc.folder}/01.webp`);
}

function versionedAsset(src) {
  const [pathname] = String(src).split("?");
  const local = path.join(ROOT, "src", pathname.replace(/^\//, ""));
  const ver = fs.existsSync(local) ? fileHash(local) : "1";
  return `${pathname}?v=${ver}`;
}

function crumbs(lang, items) {
  const parts = [`<a href="/${lang}/">${t(lang, "home")}</a>`];
  for (const item of items) {
    parts.push(item.href ? `<a href="${item.href}">${esc(item.label)}</a>` : esc(item.label));
  }
  return `<nav class="breadcrumb" aria-label="breadcrumb">${parts.join("<span>/</span>")}</nav>`;
}

function pageHeroImage(pathname) {
  if (pathname.includes("/about/services")) return "/assets/hero/hero-ocean.jpg";
  if (pathname.includes("/about/network")) return "/assets/hero/hero-port.jpg";
  if (pathname.includes("/about/history")) return "/assets/hero/hero-guangzhou.jpg";
  if (pathname.includes("/about/locations") || /\/about\/?$/.test(pathname)) return "/assets/hero/hero-guangzhou.jpg";
  if (pathname.includes("/group/indonesia")) return "/assets/hero/hero-jakarta.jpg";
  if (pathname.includes("/group/others")) return "/assets/media/hk-night.jpg";
  if (pathname.includes("/group/")) return "/assets/hero/hero-guangzhou.jpg";
  if (pathname.includes("/news/indonesia-southeast-asia-lines")) return "/assets/hero/hero-jakarta.jpg";
  if (pathname.includes("/news/belt-and-road")) return "/assets/hero/hero-port.jpg";
  if (pathname.includes("/news/free-trade-zone")) return "/assets/media/containers.jpg";
  if (pathname.includes("/news/epidemic-materials")) return "/assets/media/cargo-plane.jpg";
  if (pathname.includes("/news/sourcing")) return "/assets/media/warehouse.jpg";
  if (pathname.includes("/news/cross-border-ecommerce")) return "/assets/media/containers.jpg";
  if (pathname.includes("/news")) return "/assets/hero/hero-port.jpg";
  if (pathname.includes("/contact")) return "/assets/hero/hero-ocean.jpg";
  if (pathname.includes("/404")) return "/assets/hero/hero-port.jpg";
  return "/assets/hero/hero-port.jpg";
}

function pageKicker(lang, pathname) {
  if (pathname.includes("/about")) return lang === "zh" ? "关于伟盛" : "About Weisheng";
  if (pathname.includes("/group")) return lang === "zh" ? "集团介绍" : "Group Introduction";
  if (pathname.includes("/news")) return t(lang, "news");
  if (pathname.includes("/contact")) return t(lang, "contact");
  if (pathname.includes("/search")) return t(lang, "searchTitle");
  if (pathname.includes("/sitemap")) return t(lang, "sitemap");
  if (pathname.includes("/links")) return t(lang, "links");
  return lang === "zh" ? "伟盛国际物流" : "Weisheng International Logistics";
}

function jsonLd(data) {
  return `<script type="application/ld+json">${JSON.stringify(data)}</script>`;
}

function orgGraph(lang) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["Organization", "ProfessionalService"],
        "@id": `${SITE_URL}/#organization`,
        name: lang === "zh" ? company.legalNameZh : company.legalNameEn,
        legalName: company.legalNameZh,
        alternateName: [company.brandZh, company.brandEn, company.groupEn],
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/assets/img/logo.svg`,
        image: `${SITE_URL}/assets/og-cover.jpg`,
        foundingDate: company.founded,
        taxID: company.taxId,
        email: company.email,
        telephone: company.phone,
        address: [
          {
            "@type": "PostalAddress",
            name: lang === "zh" ? "注册地址" : "Registered address",
            streetAddress: lang === "zh" ? company.registeredAddressZh : company.registeredAddressEn,
            addressLocality: lang === "zh" ? "广州市" : "Guangzhou",
            addressRegion: lang === "zh" ? "广东省" : "Guangdong",
            addressCountry: "CN",
          },
        ],
        areaServed: ["CN", "HK", "ID", "MY", "SG", "PH", "TH"],
        contactPoint: contacts.map((c) => ({
          "@type": "ContactPoint",
          contactType: "sales",
          name: c.name,
          telephone: c.phone,
          email: c.email,
          availableLanguage: ["zh-CN", "en"],
        })),
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: lang === "zh" ? company.legalNameZh : company.legalNameEn,
        inLanguage: ["zh-CN", "en"],
        publisher: { "@id": `${SITE_URL}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/${lang}/search/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

function layout({ lang, title, description, pathname, body, schema, mdPath }) {
  const canonical = `${SITE_URL}${pathname}`;
  const zhPath = pathname.replace(/^\/en/, "/zh");
  const enPath = pathname.replace(/^\/zh/, "/en");
  const navHtml = nav[lang]
    .map((item) => {
      const current = pathname === item.href || (item.children && pathname.startsWith(item.href.replace(/\/$/, ""))) ? "page" : undefined;
      if (!item.children) {
        return `<a href="${item.href}" ${pathname === item.href ? 'aria-current="page"' : ""}>${esc(item.label)}</a>`;
      }
      return `<details><summary>${esc(item.label)}</summary><div class="sub">${item.children
        .map((child) => `<a href="${child.href}" ${pathname === child.href ? 'aria-current="page"' : ""}>${esc(child.label)}</a>`)
        .join("")}</div></details>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="${ui[lang].htmlLang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${canonical}">
  <link rel="alternate" hreflang="zh-CN" href="${SITE_URL}${zhPath}">
  <link rel="alternate" hreflang="en" href="${SITE_URL}${enPath}">
  <link rel="alternate" hreflang="x-default" href="${SITE_URL}${zhPath}">
  <link rel="describedby" href="/llms.txt">
  <link rel="alternate" type="text/markdown" href="${mdPath}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${ui[lang].locale}">
  <meta property="og:image" content="${SITE_URL}/assets/og-cover.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/img/logo.svg">
  <link rel="stylesheet" href="/assets/css/site.css?v=${ASSET_VER}">
  ${jsonLd(schema || orgGraph(lang))}
</head>
<body>
  <a class="skip" href="#main">${t(lang, "skip")}</a>
  <div class="topbar"><div class="wrap"><a href="mailto:${esc(company.email)}">${esc(company.email)}</a><a href="tel:${esc(company.phone)}">${esc(company.phone)}</a></div></div>
  <header class="header">
    <div class="wrap header-row">
      <a class="logo" href="/${lang}/"><img src="/assets/img/logo.svg" alt="${esc(lang === "zh" ? company.groupZh : company.groupEn)}"></a>
      <button class="nav-toggle" type="button" data-nav-toggle>${t(lang, "menu")}</button>
      <nav class="nav">${navHtml}</nav>
      <form class="search" action="/${lang}/search/" method="get">
        <input type="search" name="q" placeholder="${t(lang, "searchPlaceholder")}" aria-label="${t(lang, "search")}">
        <button type="submit">${t(lang, "search")}</button>
      </form>
      <a class="btn header-cta" href="/${lang}/contact/">${t(lang, "quote")}</a>
      <div class="lang">
        <a href="${switchPath(pathname, lang) === pathname ? `/${otherLang(lang)}/` : pathname.replace(`/${lang}`, `/${otherLang(lang)}`)}">${lang === "zh" ? t(lang, "langEn") : t(lang, "langZh")}</a>
      </div>
    </div>
  </header>
  <main id="main">${body}</main>
  <footer class="footer">
    <div class="wrap footer-grid">
      <div>
        <strong>${esc(lang === "zh" ? company.legalNameZh : company.legalNameEn)}</strong>
        <p>${t(lang, "credit")}：${company.taxId}</p>
        <p>${t(lang, "registered")}：${esc(lang === "zh" ? company.registeredAddressZh : company.registeredAddressEn)}</p>
      </div>
      <div>
        ${contacts.map((c) => `<p>${esc(c.name)} · <a href="tel:${c.phone}">${c.phone}</a><br><a href="mailto:${c.email}">${c.email}</a></p>`).join("")}
        <p>${t(lang, "wechat")}</p>
      </div>
      <div>
        <p><a href="/${lang}/sitemap/">${t(lang, "sitemap")}</a></p>
        <p><a href="/${lang}/links/">${t(lang, "links")}</a></p>
        <p><a href="/${lang}/contact/">${t(lang, "contact")}</a></p>
        <p><a href="/${lang}/about/">${lang === "zh" ? "公司简介" : "Company Profile"}</a></p>
      </div>
    </div>
    <div class="wrap copyright">${t(lang, "copyright")}</div>
  </footer>
  <div class="lightbox" role="dialog" aria-modal="true"><img alt=""></div>
  <button class="to-top" type="button">${t(lang, "backTop")}</button>
  <script src="/assets/js/site.js?v=${ASSET_VER}" defer></script>
</body>
</html>`;
}

function pageShell(lang, title, pathname, inner, trail) {
  const image = versionedAsset(pageHeroImage(pathname));
  return `<section class="page-hero"><img class="page-hero-bg" src="${esc(image)}" alt=""><div class="wrap">${crumbs(lang, trail)}<p class="eyebrow">${esc(pageKicker(lang, pathname))}</p><h1>${esc(title)}</h1></div></section>${inner}`;
}

function sideNav(lang, section, current) {
  const items =
    section === "about"
      ? nav[lang].find((item) => item.id === "about").children
      : nav[lang].find((item) => item.id === "group").children;
  return `<aside class="side">${items
    .map((item) => `<a href="${item.href}" ${item.href === current ? 'aria-current="page"' : ""}>${esc(item.label)}</a>`)
    .join("")}</aside>`;
}

function contactBlock(lang) {
  const address = lang === "zh" ? company.registeredAddressZh : company.registeredAddressEn;
  return `<dl class="contact-details">
    <div>
      <dt>${t(lang, "registered")}</dt>
      <dd>${esc(address)}<br><a class="map-link" href="https://maps.google.com/?q=${encodeURIComponent(address)}" target="_blank" rel="noopener">${t(lang, "mapLink")}</a></dd>
    </div>
    <div>
      <dt>${t(lang, "phone")} / ${t(lang, "email")}</dt>
      <dd class="contact-people">${contacts
        .map(
          (c) => `<p><strong>${esc(c.name)}</strong><span>${esc(lang === "zh" ? c.areaZh : c.areaEn)}</span><a href="tel:${c.phone}">${c.phone}</a><a href="mailto:${c.email}">${c.email}</a></p>`
        )
        .join("")}</dd>
    </div>
  </dl>`;
}

function faqHtml(lang) {
  return `<div class="faq">${faqs
    .map(
      (item) => `<details><summary>${esc(lang === "zh" ? item.zhQ : item.enQ)}</summary><p>${esc(lang === "zh" ? item.zhA : item.enA)}</p></details>`
    )
    .join("")}</div>`;
}

const pages = [];

function addPage(page) {
  pages.push(page);
}

if (fs.existsSync(DIST)) fs.rmSync(DIST, { recursive: true, force: true });
mkdirp(DIST);

for (const lang of ["zh", "en"]) {
  const L = lang;
  addPage({
    lang,
    pathname: `/${lang}/`,
    file: `${lang}/index.html`,
    md: `${lang}/index.md`,
    title: lang === "zh" ? company.legalNameZh : company.legalNameEn,
    description:
      lang === "zh"
        ? "广州伟盛国际货运代理有限公司提供国际物流、国际贸易、海运空运、印尼及东南亚专线、报关与仓储服务。"
        : "International logistics, trade, ocean and air freight, Indonesia and Southeast Asia lines, customs and warehousing.",
    markdown: `# ${lang === "zh" ? company.legalNameZh : company.legalNameEn}\n\n${about[lang]}\n`,
    body: `
      <section class="hero">
        ${heroes
          .map(
            (hero, i) => `<article class="hero-slide ${i === 0 ? "active" : ""}">
              ${picture(versionedAsset(hero.image), lang === "zh" ? hero.zhTitle : hero.enTitle, 'width="1920" height="1080"')}
              <div class="hero-copy"><div>
                <p class="eyebrow">${lang === "zh" ? "国际货运代理 · 广州 / 香港 / 印尼" : "International Freight Forwarding · Guangzhou / Hong Kong / Indonesia"}</p>
                ${i === 0 ? `<h1>${esc(lang === "zh" ? hero.zhTitle : hero.enTitle)}</h1>` : `<p class="hero-title">${esc(lang === "zh" ? hero.zhTitle : hero.enTitle)}</p>`}
                <p>${esc(lang === "zh" ? hero.zhText : hero.enText)}</p>
                <div class="hero-actions">
                  <a class="btn gold" href="${hero.href[lang]}">${t(lang, "viewDetails")}</a>
                  <a class="btn ghost" href="/${lang}/contact/">${t(lang, "quote")}</a>
                </div>
              </div></div>
            </article>`
          )
          .join("")}
        <div class="hero-nav"><button type="button" data-hero-prev aria-label="prev">‹</button><button type="button" data-hero-next aria-label="next">›</button></div>
        <div class="dots">${heroes.map((_, i) => `<button type="button" class="${i === 0 ? "active" : ""}" aria-label="slide ${i + 1}"></button>`).join("")}</div>
      </section>
      <section class="stats"><div class="wrap">
        <div class="stat"><strong>2006</strong><span>${lang === "zh" ? "公司成立" : "Established"}</span></div>
        <div class="stat"><strong>3</strong><span>${lang === "zh" ? "广州 · 香港 · 印尼网点" : "Offices in Guangzhou, Hong Kong and Indonesia"}</span></div>
        <div class="stat"><strong>FCL / LCL</strong><span>${lang === "zh" ? "海运空运与报关仓储" : "Ocean, air, customs and warehousing"}</span></div>
        <div class="stat"><strong>DDP</strong><span>${lang === "zh" ? "东南亚及多国门到门专线" : "Door-to-door lines across Asia and beyond"}</span></div>
      </div></section>
      <section class="section"><div class="wrap split">
        <div>
          <p class="kicker">${lang === "zh" ? "关于我们" : "About Us"}</p>
          <h2>${lang === "zh" ? "一体化国际物流与贸易服务" : "Integrated logistics and trade services"}</h2>
          <p class="lead">${esc(about[lang])}</p>
          <p><a class="btn" href="/${lang}/about/">${t(lang, "learnMore")}</a></p>
        </div>
        ${picture(versionedAsset("/assets/hero/hero-guangzhou.webp"), lang === "zh" ? "广州、香港与印度尼西亚" : "Guangzhou, Hong Kong and Indonesia", 'loading="lazy"')}
      </div></section>
      <section class="section alt"><div class="wrap">
        <p class="kicker">${t(lang, "services")}</p>
        <h2>${lang === "zh" ? "覆盖订舱、报关与仓储的供应链服务" : "Freight, customs and warehousing under one roof"}</h2>
        <div class="grid-3">${serviceCards
          .map(
            (card) => `<article class="card">${picture(versionedAsset(card.image), lang === "zh" ? card.zh : card.en, 'loading="lazy"')}<div class="body"><h3>${esc(lang === "zh" ? card.zh : card.en)}</h3><p>${esc(lang === "zh" ? card.descZh : card.descEn)}</p><a class="more" href="/${lang}/about/services/">${t(lang, "viewDetails")}</a></div></article>`
          )
          .join("")}</div>
      </div></section>
      <section class="section"><div class="wrap">
        <p class="kicker">${t(lang, "news")}</p>
        <h2>${lang === "zh" ? "业务动态与行业资讯" : "Company updates and trade insights"}</h2>
        <div class="grid-3">${news
          .map(
            (item) => `<article class="card">${picture(newsCover(item), lang === "zh" ? item.zh : item.en, 'loading="lazy"')}<div class="body"><h3>${esc(lang === "zh" ? item.zh : item.en)}</h3><p>${esc(lang === "zh" ? item.summaryZh : item.summaryEn)}</p><a class="more" href="/${lang}/news/${item.slug}/">${t(lang, "viewDetails")}</a></div></article>`
          )
          .join("")}</div>
      </div></section>
      <section class="section alt"><div class="wrap">
        <p class="kicker">${t(lang, "locations")}</p>
        <h2>${lang === "zh" ? "三地协同的跨境服务网络" : "A three-city network for cross-border customers"}</h2>
        <div class="grid-3">${locations
          .map(
            (loc) => `<article class="card">${picture(locationCover(loc), lang === "zh" ? loc.regionZh : loc.regionEn, 'loading="lazy"')}<div class="body"><h3>${esc(lang === "zh" ? loc.regionZh : loc.regionEn)}</h3><p>${esc(lang === "zh" ? loc.addressZh : loc.addressEn)}</p><a class="more" href="/${lang}/about/locations/#${loc.id}">${t(lang, "viewDetails")}</a></div></article>`
          )
          .join("")}</div>
      </div></section>
      <section class="cta-band" style="background-image:linear-gradient(90deg, rgba(8,18,32,.88), rgba(8,18,32,.55)), url('${versionedAsset("/assets/hero/hero-port.jpg")}')"><div class="wrap">
        <p class="eyebrow">${t(lang, "contact")}</p>
        <h2>${lang === "zh" ? "告诉我们您的货物与航线需求" : "Tell us about your cargo and trade lane"}</h2>
        <p>${lang === "zh" ? "欢迎通过在线留言、电话或邮件联系伟盛团队，我们会尽快回复合作咨询。" : "Contact the Weisheng team by form, phone or email. We will respond to your inquiry promptly."}</p>
        <div class="hero-actions">
          <a class="btn gold" href="/${lang}/contact/">${t(lang, "quote")}</a>
          <a class="btn ghost" href="mailto:${company.email}">${company.email}</a>
        </div>
      </div></section>
      <section class="section"><div class="wrap"><p class="kicker">${t(lang, "faq")}</p><h2>${lang === "zh" ? "常见问题" : "Frequently asked questions"}</h2>${faqHtml(lang)}</div></section>
    `,
    schema: {
      ...orgGraph(lang),
      "@graph": [
        ...orgGraph(lang)["@graph"],
        {
          "@type": "FAQPage",
          mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: lang === "zh" ? item.zhQ : item.enQ,
            acceptedAnswer: { "@type": "Answer", text: lang === "zh" ? item.zhA : item.enA },
          })),
        },
      ],
    },
  });

  const aboutTitle = lang === "zh" ? "公司简介" : "Company Profile";
  addPage({
    lang,
    pathname: `/${lang}/about/`,
    file: `${lang}/about/index.html`,
    md: `${lang}/about/index.md`,
    title: `${aboutTitle} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: about[lang].slice(0, 150),
    markdown: `# ${aboutTitle}\n\n${about[lang]}\n`,
    body: pageShell(
      lang,
      aboutTitle,
      `/${lang}/about/`,
      `<div class="wrap layout">${sideNav(lang, "about", `/${lang}/about/`)}<div class="prose">
        <p>${esc(about[lang])}</p>
        <p><strong>${esc(lang === "zh" ? company.sloganZh : company.sloganEn)}</strong></p>
        <table class="info-table">
          <tr><th>${lang === "zh" ? "名称" : "Name"}</th><td>${esc(lang === "zh" ? company.legalNameZh : company.legalNameEn)}</td></tr>
          <tr><th>${t(lang, "credit")}</th><td>${company.taxId}</td></tr>
          <tr><th>${lang === "zh" ? "成立日期" : "Founded"}</th><td>${company.founded}</td></tr>
          <tr><th>${lang === "zh" ? "注册资本" : "Registered capital"}</th><td>${lang === "zh" ? company.capitalZh : company.capitalEn}</td></tr>
          <tr><th>${lang === "zh" ? "法定代表人" : "Legal representative"}</th><td>${lang === "zh" ? company.representativeZh : company.representativeEn}</td></tr>
          <tr><th>${t(lang, "registered")}</th><td>${esc(lang === "zh" ? company.registeredAddressZh : company.registeredAddressEn)}</td></tr>
        </table>
        <div class="license">
          <h2>${t(lang, "license")}</h2>
          <a href="/assets/license/business-license.jpg" target="_blank" rel="noopener">${picture("/assets/license/business-license.webp", t(lang, "license"))}</a>
          <p><a href="${company.gsxt}" target="_blank" rel="noopener">${company.gsxt}</a></p>
        </div>
      </div></div>`,
      [{ label: lang === "zh" ? "关于伟盛" : "About Weisheng", href: `/${lang}/about/` }, { label: aboutTitle }]
    ),
  });

  addPage({
    lang,
    pathname: `/${lang}/about/history/`,
    file: `${lang}/about/history/index.html`,
    md: `${lang}/about/history/index.md`,
    title: `${lang === "zh" ? "发展历程" : "History"} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: lang === "zh" ? "广州伟盛发展历程。" : "Company history of Weisheng.",
    markdown: `# ${lang === "zh" ? "发展历程" : "History"}\n\n${history.map((h) => `- ${h.date}: ${lang === "zh" ? h.zh : h.en}`).join("\n")}\n`,
    body: pageShell(
      lang,
      lang === "zh" ? "发展历程" : "History",
      `/${lang}/about/history/`,
      `<div class="wrap layout">${sideNav(lang, "about", `/${lang}/about/history/`)}<div>
        <p class="muted">${t(lang, "pending")}</p>
        <div class="timeline">${history.map((h) => `<article><h3>${h.date}</h3><p>${esc(lang === "zh" ? h.zh : h.en)}</p></article>`).join("")}</div>
      </div></div>`,
      [{ label: lang === "zh" ? "关于伟盛" : "About Weisheng", href: `/${lang}/about/` }, { label: lang === "zh" ? "发展历程" : "History" }]
    ),
  });

  addPage({
    lang,
    pathname: `/${lang}/about/services/`,
    file: `${lang}/about/services/index.html`,
    md: `${lang}/about/services/index.md`,
    title: `${lang === "zh" ? "服务项目" : "Services"} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: lang === "zh" ? "海运进出口、空运进出口、国际专线、快递与国际贸易服务。" : "Ocean, air, dedicated lines, express and international trade services.",
    markdown: `# ${lang === "zh" ? "服务项目" : "Services"}\n\n${services
      .map((group) => `## ${lang === "zh" ? group.zh : group.en}\n${group.items.map((item) => `- ${lang === "zh" ? item.zh : item.en}: ${lang === "zh" ? item.textZh : item.textEn}`).join("\n")}`)
      .join("\n\n")}\n`,
    body: pageShell(
      lang,
      lang === "zh" ? "服务项目" : "Services",
      `/${lang}/about/services/`,
      `<div class="wrap layout">${sideNav(lang, "about", `/${lang}/about/services/`)}<div>
        ${services
          .map(
            (group) => `<section class="section" style="padding:12px 0"><h2>${esc(lang === "zh" ? group.zh : group.en)}</h2>
            ${group.items.map((item) => `<article class="card"><div class="body"><h3>${esc(lang === "zh" ? item.zh : item.en)}</h3><p>${esc(lang === "zh" ? item.textZh : item.textEn)}</p></div></article>`).join("")}
            </section>`
          )
          .join("")}
        ${contactBlock(lang)}
      </div></div>`,
      [{ label: lang === "zh" ? "关于伟盛" : "About Weisheng", href: `/${lang}/about/` }, { label: lang === "zh" ? "服务项目" : "Services" }]
    ),
    schema: {
      "@context": "https://schema.org",
      "@type": "OfferCatalog",
      name: lang === "zh" ? "服务项目" : "Services",
      itemListElement: services.map((group) => ({
        "@type": "Service",
        name: lang === "zh" ? group.zh : group.en,
        provider: { "@id": `${SITE_URL}/#organization` },
      })),
    },
  });

  addPage({
    lang,
    pathname: `/${lang}/about/network/`,
    file: `${lang}/about/network/index.html`,
    md: `${lang}/about/network/index.md`,
    title: `${lang === "zh" ? "全球网络" : "Global Network"} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: lang === "zh" ? "伟盛全球服务网络覆盖中国、香港、印尼及多国专线。" : "Service network covering China, Hong Kong, Indonesia and dedicated country lines.",
    markdown: `# ${lang === "zh" ? "全球网络" : "Global Network"}\n`,
    body: pageShell(
      lang,
      lang === "zh" ? "全球网络" : "Global Network",
      `/${lang}/about/network/`,
      `<div class="wrap layout">${sideNav(lang, "about", `/${lang}/about/network/`)}<div>
        <p>${lang === "zh" ? "公司提供中国至世界各国的海运、空运服务，并开通东南亚、南美、非洲及其他国家门到门专线。现有网点覆盖广州、香港和印度尼西亚。" : "We provide ocean and air services from China worldwide, plus door-to-door lines to Southeast Asia, South America, Africa and other countries. Current offices are in Guangzhou, Hong Kong and Indonesia."}</p>
        <p class="muted">${t(lang, "pending")}</p>
        ${gallery(lang, "news/belt-road", 5, lang === "zh" ? "全球网络" : "Global network")}
        <div class="grid-3" style="margin-top:24px">${locations
          .map((loc) => `<article class="card"><div class="body"><h3>${esc(lang === "zh" ? loc.regionZh : loc.regionEn)}</h3><p>${esc(lang === "zh" ? loc.addressZh : loc.addressEn)}</p><a href="/${lang}/about/locations/#${loc.id}">${t(lang, "viewDetails")}</a></div></article>`)
          .join("")}</div>
      </div></div>`,
      [{ label: lang === "zh" ? "关于伟盛" : "About Weisheng", href: `/${lang}/about/` }, { label: lang === "zh" ? "全球网络" : "Global Network" }]
    ),
  });

  addPage({
    lang,
    pathname: `/${lang}/about/locations/`,
    file: `${lang}/about/locations/index.html`,
    md: `${lang}/about/locations/index.md`,
    title: `${lang === "zh" ? "公司分布" : "Locations"} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: lang === "zh" ? "广州、香港、印度尼西亚公司分布与地址。" : "Office locations in Guangzhou, Hong Kong and Indonesia.",
    markdown: `# ${lang === "zh" ? "公司分布" : "Locations"}\n\n${locations
      .map((loc) => `## ${lang === "zh" ? loc.regionZh : loc.regionEn}\n${(lang === "zh" ? loc.companiesZh : loc.companiesEn).join(", ")}\n${lang === "zh" ? loc.addressZh : loc.addressEn}\n${lang === "zh" ? loc.textZh : loc.textEn}`)
      .join("\n\n")}\n`,
    body: pageShell(
      lang,
      lang === "zh" ? "公司分布" : "Locations",
      `/${lang}/about/locations/`,
      `<div class="wrap layout">${sideNav(lang, "about", `/${lang}/about/locations/`)}<div>
        ${locations
          .map(
            (loc) => `<section id="${loc.id}" class="section" style="padding:8px 0 28px">
              <h2>${esc(lang === "zh" ? loc.regionZh : loc.regionEn)}</h2>
              ${(lang === "zh" ? loc.companiesZh : loc.companiesEn).map((name) => `<p><strong>${esc(name)}</strong></p>`).join("")}
              <p>${esc(lang === "zh" ? loc.addressZh : loc.addressEn)}</p>
              <p>${esc(lang === "zh" ? loc.textZh : loc.textEn)}</p>
              ${gallery(lang, loc.folder, loc.count, lang === "zh" ? loc.regionZh : loc.regionEn)}
            </section>`
          )
          .join("")}
      </div></div>`,
      [{ label: lang === "zh" ? "关于伟盛" : "About Weisheng", href: `/${lang}/about/` }, { label: lang === "zh" ? "公司分布" : "Locations" }]
    ),
  });

  const groupPages = [
    {
      slug: "guangzhou",
      titleZh: "广州伟盛",
      titleEn: "Weisheng Guangzhou",
      loc: locations[0],
      extra: true,
    },
    {
      slug: "indonesia",
      titleZh: "印尼伟盛",
      titleEn: "Weisheng Indonesia",
      loc: locations[2],
    },
    {
      slug: "others",
      titleZh: "其他",
      titleEn: "Others",
      loc: locations[1],
    },
  ];
  for (const group of groupPages) {
    const title = lang === "zh" ? group.titleZh : group.titleEn;
    addPage({
      lang,
      pathname: `/${lang}/group/${group.slug}/`,
      file: `${lang}/group/${group.slug}/index.html`,
      md: `${lang}/group/${group.slug}/index.md`,
      title: `${title} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
      description: lang === "zh" ? group.loc.textZh : group.loc.textEn,
      markdown: `# ${title}\n\n${(lang === "zh" ? group.loc.companiesZh : group.loc.companiesEn).join("\n")}\n${lang === "zh" ? group.loc.addressZh : group.loc.addressEn}\n`,
      body: pageShell(
        lang,
        title,
        `/${lang}/group/${group.slug}/`,
        `<div class="wrap layout">${sideNav(lang, "group", `/${lang}/group/${group.slug}/`)}<div>
          ${(lang === "zh" ? group.loc.companiesZh : group.loc.companiesEn).map((name) => `<p><strong>${esc(name)}</strong></p>`).join("")}
          <p>${esc(lang === "zh" ? group.loc.addressZh : group.loc.addressEn)}</p>
          <p>${esc(lang === "zh" ? group.loc.textZh : group.loc.textEn)}</p>
          ${group.extra ? `<div class="license"><h2>${t(lang, "license")}</h2>${picture("/assets/license/business-license.webp", t(lang, "license"))}</div>` : ""}
          ${gallery(lang, group.loc.folder, group.loc.count, title)}
        </div></div>`,
        [{ label: lang === "zh" ? "集团介绍" : "Group Introduction" }, { label: title }]
      ),
    });
  }

  addPage({
    lang,
    pathname: `/${lang}/news/`,
    file: `${lang}/news/index.html`,
    md: `${lang}/news/index.md`,
    title: `${t(lang, "news")} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: lang === "zh" ? "伟盛最新消息与业务资讯。" : "Latest news from Weisheng.",
    markdown: `# ${t(lang, "news")}\n\n${news.map((item) => `- [${lang === "zh" ? item.zh : item.en}](/${lang}/news/${item.slug}/)`).join("\n")}\n`,
    body: pageShell(
      lang,
      t(lang, "news"),
      `/${lang}/news/`,
      `<div class="wrap section"><div class="grid-3">${news
        .map(
          (item) => `<article class="card">${picture(newsCover(item), lang === "zh" ? item.zh : item.en, 'loading="lazy"')}<div class="body"><p class="muted">${item.date}</p><h3>${esc(lang === "zh" ? item.zh : item.en)}</h3><p>${esc(lang === "zh" ? item.summaryZh : item.summaryEn)}</p><a class="more" href="/${lang}/news/${item.slug}/">${t(lang, "viewDetails")}</a></div></article>`
        )
        .join("")}</div></div>`,
      [{ label: t(lang, "news") }]
    ),
  });

  news.forEach((item, idx) => {
    const title = lang === "zh" ? item.zh : item.en;
    const prev = news[idx - 1];
    const next = news[idx + 1];
    addPage({
      lang,
      pathname: `/${lang}/news/${item.slug}/`,
      file: `${lang}/news/${item.slug}/index.html`,
      md: `${lang}/news/${item.slug}/index.md`,
      title: `${title} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
      description: lang === "zh" ? item.summaryZh : item.summaryEn,
      markdown: `# ${title}\n\n${item.date}\n\n${newsParagraphs(item, lang).join("\n\n")}\n`,
      body: pageShell(
        lang,
        title,
        `/${lang}/news/${item.slug}/`,
        `<div class="wrap layout"><aside class="side"><strong>${t(lang, "related")}</strong>${news
          .map((n) => `<a href="/${lang}/news/${n.slug}/" ${n.slug === item.slug ? 'aria-current="page"' : ""}>${esc(lang === "zh" ? n.zh : n.en)}</a>`)
          .join("")}</aside><article>
            <p class="muted">${t(lang, "published")}：${item.date}</p>
            ${newsParagraphs(item, lang).map((para) => `<p>${esc(para)}</p>`).join("")}
            ${item.slug === "sourcing" || item.slug === "cross-border-ecommerce" ? `<p class="muted">${t(lang, "trademark")}</p>` : ""}
            <h2>${t(lang, "gallery")}</h2>
            ${gallery(lang, `news/${item.folder}`, item.count, title)}
            <p>${prev ? `<a href="/${lang}/news/${prev.slug}/">${t(lang, "prev")}</a>` : ""} ${next ? `<a href="/${lang}/news/${next.slug}/">${t(lang, "next")}</a>` : ""}</p>
          </article></div>`,
        [{ label: t(lang, "news"), href: `/${lang}/news/` }, { label: title }]
      ),
      schema: {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: title,
        datePublished: item.date,
        dateModified: item.date,
        inLanguage: ui[lang].htmlLang,
        image: [`${SITE_URL}${newsImage(item).replace(".webp", ".jpg")}`],
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        mainEntityOfPage: `${SITE_URL}/${lang}/news/${item.slug}/`,
      },
    });
  });

  addPage({
    lang,
    pathname: `/${lang}/contact/`,
    file: `${lang}/contact/index.html`,
    md: `${lang}/contact/index.md`,
    title: `${t(lang, "contact")} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: lang === "zh" ? "联系广州伟盛，获取国际物流与贸易服务。" : "Contact Weisheng for international logistics and trade services.",
    markdown: `# ${t(lang, "contact")}\n\n${lang === "zh" ? company.registeredAddressZh : company.registeredAddressEn}\n${company.email}\n`,
    body: pageShell(
      lang,
      t(lang, "contact"),
      `/${lang}/contact/`,
      `<div class="wrap section contact-grid">
        <div class="contact-panel">
          <p class="kicker">${t(lang, "contact")}</p>
          <h2>${lang === "zh" ? "与伟盛团队取得联系" : "Speak with the Weisheng team"}</h2>
          <p class="lead">${lang === "zh" ? "如您有合作意向或其它不明白的事项，可在此留言给我们，我们会第一时间为你解答。" : "If you have a cooperation inquiry or any questions, leave a message and we will reply as soon as possible."}</p>
          ${contactBlock(lang)}
        </div>
        <form class="form form-panel" data-contact-form data-inbox="${company.email}" novalidate
          data-sending="${esc(t(lang, "sending"))}"
          data-sent-btn="${esc(t(lang, "sentBtn"))}"
          data-sent-title="${esc(t(lang, "sentTitle"))}"
          data-sent-note="${esc(t(lang, "sentNote"))}"
          data-fail-title="${esc(t(lang, "failTitle"))}"
          data-fail-note="${esc(t(lang, "failNote"))}"
          data-net-title="${esc(t(lang, "netTitle"))}">
          <input type="hidden" name="_subject" value="${lang === "zh" ? "wscargo.com 网站留言" : "wscargo.com website inquiry"}">
          <input type="hidden" name="_template" value="table">
          <input type="hidden" name="_captcha" value="false">
          <input type="hidden" name="_replyto" value="">
          <input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
          <p class="kicker">${lang === "zh" ? "在线留言" : "Send a message"}</p>
          <h2>${lang === "zh" ? "告诉我们您的货物与航线需求" : "Tell us about your cargo and trade lane"}</h2>
          <label>${t(lang, "name")}<input name="name" required></label>
          <label>${t(lang, "email")}<input name="email" type="email" required></label>
          <label>${t(lang, "message")}<textarea name="message" rows="6" required></textarea></label>
          <button class="btn" type="submit">${t(lang, "submit")}</button>
          <div class="form-status" data-form-status hidden>
            <strong></strong>
            <p></p>
            <p><a data-mailto href="mailto:${company.email}">${t(lang, "openDraft")}</a></p>
          </div>
        </form>
      </div>`,
      [{ label: t(lang, "contact") }]
    ),
    schema: {
      "@context": "https://schema.org",
      "@type": "ContactPage",
      name: t(lang, "contact"),
      url: `${SITE_URL}/${lang}/contact/`,
    },
  });

  const sitemapLinks = pages
    .filter((p) => p.lang === lang)
    .map((p) => `<li><a href="${p.pathname}">${esc(p.title)}</a></li>`)
    .join("");
  addPage({
    lang,
    pathname: `/${lang}/sitemap/`,
    file: `${lang}/sitemap/index.html`,
    md: `${lang}/sitemap/index.md`,
    title: `${t(lang, "sitemap")} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: t(lang, "sitemap"),
    markdown: `# ${t(lang, "sitemap")}\n`,
    body: pageShell(lang, t(lang, "sitemap"), `/${lang}/sitemap/`, `<div class="wrap section"><ul class="sitemap-list">${sitemapLinks}<li><a href="/${lang}/links/">${t(lang, "links")}</a></li><li><a href="/${lang}/search/">${t(lang, "search")}</a></li></ul></div>`, [
      { label: t(lang, "sitemap") },
    ]),
  });

  addPage({
    lang,
    pathname: `/${lang}/links/`,
    file: `${lang}/links/index.html`,
    md: `${lang}/links/index.md`,
    title: `${t(lang, "links")} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: t(lang, "links"),
    markdown: `# ${t(lang, "links")}\n\n${links.map((item) => `- ${lang === "zh" ? item.zh : item.en}${item.url ? ` ${item.url}` : ""}`).join("\n")}\n`,
    body: pageShell(
      lang,
      t(lang, "links"),
      `/${lang}/links/`,
      `<div class="wrap section"><ul class="link-list">${links
        .map((item) =>
          item.url
            ? `<li><a href="${item.url}" target="_blank" rel="noopener">${esc(lang === "zh" ? item.zh : item.en)}</a></li>`
            : `<li>${esc(lang === "zh" ? item.zh : item.en)}</li>`
        )
        .join("")}</ul></div>`,
      [{ label: t(lang, "links") }]
    ),
  });

  addPage({
    lang,
    pathname: `/${lang}/search/`,
    file: `${lang}/search/index.html`,
    md: `${lang}/search/index.md`,
    title: `${t(lang, "searchTitle")} | ${lang === "zh" ? company.legalNameZh : "Weisheng"}`,
    description: t(lang, "searchTitle"),
    markdown: `# ${t(lang, "searchTitle")}\n`,
    body: pageShell(
      lang,
      t(lang, "searchTitle"),
      `/${lang}/search/`,
      `<div class="wrap section" data-search-page data-empty="${esc(t(lang, "searchNone"))}">
        <form class="search" action="/${lang}/search/" method="get"><input type="search" name="q" placeholder="${t(lang, "searchPlaceholder")}"><button>${t(lang, "search")}</button></form>
        <p class="muted" data-search-hint>${t(lang, "searchEmpty")}</p>
        <div class="grid-2" data-search-results></div>
      </div>`,
      [{ label: t(lang, "searchTitle") }]
    ),
  });

  write(
    path.join(DIST, `${lang}/404.html`),
    layout({
      lang,
      title: t(lang, "notFoundTitle"),
      description: t(lang, "notFoundText"),
      pathname: `/${lang}/404.html`,
      mdPath: `/${lang}/index.md`,
      body: `${pageShell(lang, t(lang, "notFoundTitle"), `/${lang}/404.html`, `<section class="section"><div class="wrap"><p>${t(lang, "notFoundText")}</p><p><a class="btn" href="/${lang}/">${t(lang, "home")}</a></p></div></section>`, [{ label: t(lang, "notFoundTitle") }])}`,
    })
  );
}

copyDir(path.join(ROOT, "src/assets"), path.join(DIST, "assets"));
copyDir(path.join(ROOT, "src/css"), path.join(DIST, "assets/css"));
copyDir(path.join(ROOT, "src/js"), path.join(DIST, "assets/js"));
mkdirp(path.join(DIST, "assets/img"));
fs.copyFileSync(path.join(ROOT, "src/static/logo.svg"), path.join(DIST, "assets/img/logo.svg"));
fs.copyFileSync(path.join(ROOT, "src/assets/og-cover.jpg"), path.join(DIST, "assets/og-cover.jpg"));
ASSET_VER = fileHash(path.join(DIST, "assets/css/site.css")) + fileHash(path.join(DIST, "assets/js/site.js"));

for (const page of pages) {
  const html = layout({
    lang: page.lang,
    title: page.title,
    description: page.description,
    pathname: page.pathname,
    body: page.body,
    schema: page.schema,
    mdPath: `/${page.md}`,
  });
  write(path.join(DIST, page.file), html);
  write(path.join(DIST, page.md), page.markdown);
}

write(
  path.join(DIST, "index.html"),
  `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/zh/"><link rel="canonical" href="${SITE_URL}/zh/"><title>${company.legalNameZh}</title></head><body><p><a href="/zh/">中文</a> · <a href="/en/">English</a></p></body></html>`
);
write(path.join(DIST, "404.html"), fs.readFileSync(path.join(DIST, "zh/404.html")));

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages
  .map((page) => {
    const zh = page.pathname.replace(/^\/en/, "/zh");
    const en = page.pathname.replace(/^\/zh/, "/en");
    return `  <url><loc>${SITE_URL}${page.pathname}</loc><xhtml:link rel="alternate" hreflang="zh-CN" href="${SITE_URL}${zh}"/><xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}${en}"/></url>`;
  })
  .join("\n")}
</urlset>
`;
write(path.join(DIST, "sitemap.xml"), sitemap);
write(
  path.join(DIST, "robots.txt"),
  `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ChatGPT-User\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n`
);

const llms = `# ${company.legalNameZh}

> ${company.legalNameZh}从事国际物流与国际贸易，提供海运、空运、报关、仓储及多国专线服务，网点覆盖广州、香港和印度尼西亚。

- 法定名称: ${company.legalNameZh}
- 英文名称: ${company.legalNameEn}
- 统一社会信用代码: ${company.taxId}
- 成立日期: ${company.founded}
- 官网: ${SITE_URL}/
- 邮箱: ${company.email}

## 核心页面

- [公司简介](${SITE_URL}/zh/about/index.md): 主体介绍与营业执照信息
- [服务项目](${SITE_URL}/zh/about/services/index.md): 海运、空运、专线、快递、国际贸易
- [公司分布](${SITE_URL}/zh/about/locations/index.md): 广州、香港、印尼网点
- [联系我们](${SITE_URL}/zh/contact/index.md): 地址、电话、邮箱
- [English home](${SITE_URL}/en/index.md): English overview
`;
write(path.join(DIST, "llms.txt"), llms);
write(
  path.join(DIST, "llms-full.txt"),
  `${llms}\n## 公司简介\n\n${about.zh}\n\n## English profile\n\n${about.en}\n\n## FAQ\n\n${faqs.map((f) => `Q: ${f.zhQ}\nA: ${f.zhA}`).join("\n\n")}\n`
);

const searchIndex = pages.map((page) => ({
  lang: page.lang,
  url: page.pathname,
  title: page.title,
  summary: page.description,
  text: `${page.title} ${page.description} ${page.markdown}`,
}));
write(path.join(DIST, "search-index.json"), JSON.stringify(searchIndex));

write(
  path.join(DIST, "_headers"),
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/assets/css/*\n  ! Cache-Control\n  Cache-Control: public, max-age=0, must-revalidate\n\n/assets/js/*\n  ! Cache-Control\n  Cache-Control: public, max-age=0, must-revalidate\n`
);
write(path.join(DIST, "_redirects"), `/ /zh/ 302\n/zh /zh/ 301\n/en /en/ 301\n`);

console.log(`Built ${pages.length} pages into ${DIST}`);
