import { readFileSync } from "node:fs"
import { join } from "node:path"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { GerrardMark } from "@/components/GerrardMark"

const MASTER = readFileSync(join(__dirname, "..", "..", "public", "gerrard.svg"), "utf8")

// The drawing as a list of shapes: tag plus the attributes that define the geometry
function shapes(svg: string): string[] {
  return [...svg.matchAll(/<(path|circle)\b([^>]*?)\/?>/g)].map(([, tag, attrs]) => {
    const geometry = [...attrs.matchAll(/\b(d|cx|cy|r|fill-rule)="([^"]*)"/g)].map(([, name, value]) => `${name}=${value}`)
    return `${tag} ${geometry.join(" ")}`
  })
}

describe("GerrardMark", () => {
  it("draws the same shapes as the master public/gerrard.svg", () => {
    const rendered = shapes(renderToStaticMarkup(<GerrardMark />))
    expect(rendered.length).toBeGreaterThan(0)
    expect(rendered).toEqual(shapes(MASTER))
  })

  it("keeps the master file free of anything active or external", () => {
    expect(MASTER).not.toMatch(/<script|<style|<foreignObject|<image|href=|\bon\w+=|data:|url\(/i)
    expect(MASTER).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it("is decorative by default and named when given a title", () => {
    expect(renderToStaticMarkup(<GerrardMark />)).toContain('aria-hidden="true"')

    const named = renderToStaticMarkup(<GerrardMark title="Futspring" />)
    expect(named).toContain('role="img"')
    expect(named).toMatch(/aria-labelledby="([^"]+)".*<title id="\1">Futspring<\/title>/)
    expect(named).not.toContain("aria-hidden")

    const labelled = renderToStaticMarkup(<GerrardMark aria-label="Futspring" />)
    expect(labelled).toContain('role="img"')
    expect(labelled).not.toContain("aria-hidden")
  })
})
