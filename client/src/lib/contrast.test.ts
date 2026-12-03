import { describe, expect, it } from "vitest"
import css from "@/index.css?raw"
import { CONTRAST_PAIRS, compositeOver, contrastRatio, hslTripletToRgb, parseThemeTokens, resolveToken, tokenContrast } from "@/lib/contrast"

describe("contrast helpers", () => {
  it("converts HSL triplets", () => {
    expect(hslTripletToRgb("0 0% 100%")).toEqual([255, 255, 255])
    expect(hslTripletToRgb("197 94% 43.1%").map(Math.round)).toEqual([7, 155, 213]) // #0799D5 (the triplet is rounded)
  })

  it("matches the WCAG reference ratios", () => {
    expect(contrastRatio([255, 255, 255], [0, 0, 0])).toBeCloseTo(21, 5)
  })

  it("resolves aliases in the single palette", () => {
    const tokens = parseThemeTokens(":root { --a: 0 0% 0%; --b: var(--a); }")
    expect(resolveToken(tokens, "b")).toBe("0 0% 0%")
  })

  it("composites in sRGB before computing relative luminance", () => {
    expect(compositeOver([200, 100, 0], 0.6, [0, 100, 200])).toEqual([120, 100, 80])
  })
})

const tokens = parseThemeTokens(css)
const rgb = (name: string) => hslTripletToRgb(resolveToken(tokens, name))

describe("Clean Glass contrast", () => {
  it.each(CONTRAST_PAIRS)("%s on %s ≥ %s:1", (foreground, background, minimum) => {
    expect(tokenContrast(tokens, foreground, background)).toBeGreaterThanOrEqual(minimum)
  })

  const frameForegrounds = ["foreground", "muted-foreground", "brand-text", "highlight-text"]
  it.each(["canvas-from", "canvas-to"])("keeps text, focus and controls legible over the frame on %s", (stop) => {
    const frame = compositeOver(rgb("frame"), Number(resolveToken(tokens, "frame-alpha")), rgb(stop))
    for (const foreground of frameForegrounds) {
      expect(contrastRatio(rgb(foreground), frame), foreground).toBeGreaterThanOrEqual(4.5)
    }
    for (const foreground of ["ring", "input"]) {
      expect(contrastRatio(rgb(foreground), frame), foreground).toBeGreaterThanOrEqual(3)
    }
  })

  it.each(frameForegrounds)("keeps %s legible on the opaque fallback and cards", (foreground) => {
    expect(tokenContrast(tokens, foreground, "frame-solid")).toBeGreaterThanOrEqual(4.5)
    expect(tokenContrast(tokens, foreground, "card")).toBeGreaterThanOrEqual(4.5)
  })

  it("keeps overlay text legible even over white", () => {
    const pop = compositeOver(rgb("pop"), Number(resolveToken(tokens, "pop-alpha")), [255, 255, 255])
    for (const foreground of frameForegrounds) {
      expect(contrastRatio(rgb(foreground), pop), foreground).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrastRatio(rgb("ring"), pop)).toBeGreaterThanOrEqual(3)
  })
})
