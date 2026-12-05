import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { contentSecurityPolicy } from "@/lib/csp"

// The policy is written into dist/index.html by the build (src/lib/csp.ts); nginx only adds frame-ancestors.
// The built file is checked when dist/ exists, and CI builds before testing.
const CLIENT = join(__dirname, "..", "..")
const DIST = join(CLIENT, "dist")
const indexHtml = readFileSync(join(CLIENT, "index.html"), "utf8")
const nginx = readFileSync(join(CLIENT, "..", "ops", "nginx", "futspring.conf"), "utf8")
const built = existsSync(join(DIST, "index.html"))

function directive(policy: string, name: string): string[] {
  const found = policy
    .split(";")
    .map((part) => part.trim().split(/\s+/))
    .find(([key]) => key === name)
  return found ? found.slice(1) : []
}

describe("Content-Security-Policy", () => {
  it("uses no inline scripts and fixes browser chrome to the dark canvas", () => {
    expect(indexHtml).not.toMatch(/<script\b(?![^>]*\ssrc=)/i)
    expect(indexHtml).toContain('<meta name="theme-color" content="#09090C" />')
  })

  it("allows only same-origin scripts", () => {
    const policy = contentSecurityPolicy("https://futspring.luisgosampaio.com/api")
    expect(directive(policy, "default-src")).toEqual(["'self'"])
    expect(directive(policy, "script-src")).toEqual(["'self'"])
    expect(directive(policy, "object-src")).toEqual(["'none'"])
    expect(policy).not.toContain("unsafe-eval")
    // a meta policy ignores frame-ancestors (and the browser warns): it is nginx's
    expect(directive(policy, "frame-ancestors")).toEqual([])
  })

  it("connects to the API's origin, and its wss: host when it is https", () => {
    expect(directive(contentSecurityPolicy("https://futspring.luisgosampaio.com/api"), "connect-src")).toEqual([
      "'self'",
      "https://futspring.luisgosampaio.com",
      "wss://futspring.luisgosampaio.com",
    ])
    expect(directive(contentSecurityPolicy("http://localhost:8080"), "connect-src")).toEqual([
      "'self'",
      "http://localhost:8080",
    ])
  })

  it("nginx only adds frame-ancestors, with no policy of its own to keep in sync", () => {
    const headers = [...nginx.matchAll(/add_header\s+(Content-Security-Policy\S*)\s+"([^"]+)"/g)]
    expect(headers.map(([, name, value]) => [name, value])).toEqual([["Content-Security-Policy", "frame-ancestors 'none'"]])
  })

  it.runIf(built || process.env.CI)("enforces CSP before preloading the same-origin Latin Geist font", () => {
    const distHtml = readFileSync(join(DIST, "index.html"), "utf8")
    const meta = distHtml.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)
    const policy = meta?.[1] ?? ""
    expect(directive(policy, "script-src")).toEqual(["'self'"])
    expect(directive(policy, "font-src")).toEqual([])
    expect(directive(policy, "default-src")).toEqual(["'self'"])
    expect(distHtml).not.toMatch(/<script\b(?![^>]*\ssrc=)/i)

    const preload = distHtml.match(/<link rel="preload" href="(\/assets\/geist-latin-wght-normal-[^"]+\.woff2)" as="font" type="font\/woff2" crossorigin(?:="")?>/)
    expect(preload).not.toBeNull()
    expect(distHtml.indexOf("Content-Security-Policy")).toBeLessThan(preload?.index ?? -1)
    expect(existsSync(join(DIST, preload?.[1] ?? "missing"))).toBe(true)
  })

  it.runIf(built || process.env.CI)("the built CSS loads no font from a data: URI (font-src is 'self')", () => {
    const css = readdirSync(join(DIST, "assets"))
      .filter((file) => file.endsWith(".css"))
      .map((file) => readFileSync(join(DIST, "assets", file), "utf8"))
    expect(css.length).toBeGreaterThan(0)
    for (const sheet of css) expect(sheet).not.toMatch(/url\(\s*["']?data:(?:font|application\/(?:x-)?font)/)
  })
})
