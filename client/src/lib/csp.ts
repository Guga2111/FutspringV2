import type { Plugin } from "vite"

// Build-time only (vite.config.ts and csp.test.ts): the app never imports this module.
//
// The build writes the CSP to dist/index.html so installed PWAs pick it up through the update prompt.
// nginx still supplies frame-ancestors, which a meta policy cannot carry.

// mirrors the fallback of src/lib/config.ts
const DEFAULT_API_URL = "http://localhost:8080"

// connect-src: the API's origin (another origin in dev builds and the tunnels; the page's own in production) and,
// for an https API, its wss: host, because older Safari doesn't match WebSockets with 'self'.
// style-src 'unsafe-inline': Radix, recharts and sonner write style attributes.
export function contentSecurityPolicy(apiUrl: string): string {
  const api = new URL(apiUrl)
  const connect = ["'self'", api.origin, ...(api.protocol === "https:" ? [`wss://${api.host}`] : [])]
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    `connect-src ${[...new Set(connect)].join(" ")}`,
    "worker-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ")
}

// Writes the policy right after <meta charset>, before asset links and scripts
export function contentSecurityPolicyMeta(): Plugin {
  let apiUrl = DEFAULT_API_URL
  return {
    name: "csp-meta",
    apply: "build",
    enforce: "post",
    configResolved(config) {
      apiUrl = config.env.VITE_API_URL || DEFAULT_API_URL
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const charset = /<meta charset="[^"]*"\s*\/?>/i
        if (!charset.test(html)) throw new Error("csp-meta: index.html has no <meta charset>")
        const policy = contentSecurityPolicy(apiUrl)
        return html.replace(charset, (tag) => `${tag}\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`)
      },
    },
  }
}
