const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

function withHeaders(response, url) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(key, value);
  }
  const type = headers.get("content-type") || "";
  if (type.includes("text/html") && response.status !== 404) {
    const mdPath = url.pathname.endsWith("/")
      ? `${url.pathname}index.md`
      : url.pathname.endsWith(".html")
        ? url.pathname.replace(/\.html$/, ".md")
        : `${url.pathname}.md`;
    headers.append("Link", `</llms.txt>; rel="describedby"`);
    headers.append("Link", `<${mdPath}>; rel="alternate"; type="text/markdown"`);
  } else if (type.includes("text/html")) {
    headers.append("Link", `</llms.txt>; rel="describedby"`);
  }
  if (url.hostname.endsWith(".workers.dev") || url.hostname.includes("preview")) {
    headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/" || url.pathname === "") {
      const cookie = request.headers.get("Cookie") || "";
      const saved = /(?:^|;\s*)lang=(zh|en)/.exec(cookie)?.[1];
      const accept = (request.headers.get("Accept-Language") || "").toLowerCase();
      const lang = saved || (accept.startsWith("en") ? "en" : "zh");
      return Response.redirect(new URL(`/${lang}/`, url), 302);
    }

    if (url.pathname === "/zh" || url.pathname === "/en") {
      return Response.redirect(new URL(`${url.pathname}/`, url), 301);
    }

    let response = await env.ASSETS.fetch(request);

    if (response.status === 404) {
      const fallback = url.pathname.startsWith("/en") ? "/en/404.html" : "/zh/404.html";
      const notFound = await env.ASSETS.fetch(new URL(fallback, url));
      response = new Response(notFound.body, { status: 404, headers: notFound.headers });
    }

    return withHeaders(response, url);
  },
};
