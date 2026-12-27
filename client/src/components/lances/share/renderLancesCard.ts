import { editionLabel, editionPeriod, editionYears } from "@/components/lances/editionLabels"
import { imageSnapshot, subscribeImage } from "@/lib/privateImages"
import { getInitials } from "@/lib/utils"
import { defaultLancesCrop } from "@/schemas/pelada"
import { awardTypeLabel, type LancesCrop, type LancesWinner, type PeladaSeasonSummary } from "@/types/pelada"
import { lancesWinnerDetail, lancesWinnerScore } from "@/utils/lancesScenes"
import { lancesFormats, lancesShareStats, type LancesFormat, type LancesShareCard } from "@/utils/lancesShare"

type Context = CanvasRenderingContext2D
const width = 1080
const inset = 64

function loadImage(url: string, signal: AbortSignal): Promise<HTMLImageElement | undefined> {
  if (signal.aborted) return Promise.resolve(undefined)
  return new Promise((resolve) => {
    const image = new Image()
    function finish(result?: HTMLImageElement) {
      signal.removeEventListener("abort", abort)
      image.onload = image.onerror = null
      resolve(result)
    }
    function abort() {
      finish()
      image.removeAttribute("src")
    }
    signal.addEventListener("abort", abort, { once: true })
    image.onload = () => finish(image)
    image.onerror = () => finish()
    image.src = url
  })
}

function loadPrivatePhoto(userId: number, filename: string | null | undefined, signal: AbortSignal) {
  if (!filename || signal.aborted) return Promise.resolve(undefined)
  const imageName = filename
  return new Promise<HTMLImageElement | undefined>((resolve) => {
    function release() {
      signal.removeEventListener("abort", abort)
      unsubscribe()
    }
    function abort() {
      release()
      resolve(undefined)
    }
    function check() {
      const url = imageSnapshot(userId, imageName)
      if (url === undefined) return
      // Keep the shared blob URL alive until the browser has decoded the image.
      void (url ? loadImage(url, signal) : Promise.resolve(undefined)).then((image) => {
        release()
        resolve(image)
      })
    }
    const unsubscribe = subscribeImage(userId, imageName, check)
    signal.addEventListener("abort", abort, { once: true })
    check()
  })
}

async function loadPortrait(userId: number, winner: LancesWinner, signal: AbortSignal) {
  const edition = await loadPrivatePhoto(userId, winner.photo?.image, signal)
  if (edition) return { image: edition, crop: winner.photo ?? defaultLancesCrop }
  const profile = await loadPrivatePhoto(userId, winner.profileImage, signal)
  return { image: profile, crop: defaultLancesCrop }
}

function cropPhoto(ctx: Context, image: HTMLImageElement, crop: LancesCrop, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight) * crop.zoom / 100
  const scaledWidth = image.naturalWidth * scale
  const scaledHeight = image.naturalHeight * scale
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  // This is object-fit: cover plus object-position and a scale around the same position.
  ctx.drawImage(image, x + (w - scaledWidth) * crop.x / 100, y + (h - scaledHeight) * crop.y / 100, scaledWidth, scaledHeight)
  ctx.restore()
}

function text(ctx: Context, value: string, x: number, y: number, maxWidth: number, color: string, size: number, display = false) {
  ctx.fillStyle = color
  ctx.font = display ? `800 ${size}px "Barlow Condensed", sans-serif` : `700 ${size}px "Geist Variable", sans-serif`
  ctx.fillText(value, x, y, maxWidth)
}

function headlineLines(value: string) {
  const words = value.toLocaleUpperCase("pt-BR").split(/\s+/)
  if (words.length === 1) return words
  const midpoint = Math.ceil(words.length / 2)
  return [words.slice(0, midpoint).join(" "), words.slice(midpoint).join(" ")]
}

function divider(ctx: Context, y: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(inset, y, width - inset * 2, 2)
}

function compactText(ctx: Context, value: string, x: number, y: number, maxWidth: number, color: string, size: number) {
  ctx.font = `700 ${size}px "Geist Variable", sans-serif`
  if (ctx.measureText(value).width > maxWidth) {
    const characters = Array.from(value)
    while (characters.length && ctx.measureText(`${characters.join("")}…`).width > maxWidth) characters.pop()
    value = `${characters.join("").trimEnd()}…`
  }
  text(ctx, value, x, y, maxWidth, color, size)
}

export async function renderLancesCard({ userId, name, summary, card, format }: {
  userId: number; name: string; summary: PeladaSeasonSummary; card: LancesShareCard; format: LancesFormat
}, signal: AbortSignal) {
  const { award } = card
  const [logo, cover, portraits] = await Promise.all([
    loadImage("/gerrard.svg", signal),
    award ? undefined : loadPrivatePhoto(userId, summary.cover?.image, signal),
    Promise.all((award?.winners ?? []).map((winner) => loadPortrait(userId, winner, signal))),
    // Canvas font draws don't automatically wait for web fonts.
    Promise.allSettled([
      document.fonts.load('800 120px "Barlow Condensed"'),
      document.fonts.load('700 34px "Geist Variable"'),
    ]),
  ])
  signal.throwIfAborted()
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = lancesFormats[format]
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("Canvas indisponível")

  const css = getComputedStyle(document.documentElement)
  const token = (name: string, opacity = 1) => `hsl(${css.getPropertyValue(`--${name}`).trim()} / ${opacity})`
  const color = {
    background: token("background"), foreground: token("foreground"), brand: token("brand"),
    highlight: token("highlight-text"), border: token("input"), panel: token("card-elevated"),
  }
  const story = format === "story"
  const top = story ? 115 : 64
  const body = width - inset * 2
  ctx.fillStyle = color.background
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = color.brand
  ctx.beginPath()
  ctx.roundRect(inset, top, 66, 66, 14)
  ctx.fill()
  if (logo) ctx.drawImage(logo, inset + 9, top + 9, 48, 48)
  text(ctx, "Futspring", inset + 85, top + 49, 340, color.foreground, 42)
  ctx.textAlign = "right"
  text(ctx, `LANCES / ${editionYears(summary)}`, width - inset, top + 46, 430, color.brand, 32)
  ctx.textAlign = "left"

  if (award) {
    const tied = award.winners.length > 1
    text(ctx, awardTypeLabel[award.type].toLocaleUpperCase("pt-BR"), inset, top + 191, body, color.highlight, 112, true)
    text(ctx, name, inset, top + 252, body, color.foreground, 42)
    const startY = top + 298
    const endY = canvas.height - (story ? 175 : 120)
    const columns = Math.min(award.winners.length, Math.ceil(Math.sqrt(award.winners.length * (story ? 1 : 1.5))))
    const rows = Math.ceil(award.winners.length / columns)
    const gap = Math.min(24, 140 / rows)
    const cellWidth = (body - (columns - 1) * gap) / columns
    const cellHeight = (endY - startY - (rows - 1) * gap) / rows
    const size = Math.max(1, Math.min(cellWidth, cellHeight * 0.78, story ? 830 : 650))
    const caption = Math.max(4, Math.min(tied ? 34 : 50, (cellHeight - size) / 3.4))
    const offset = Math.max(0, (cellHeight - size - caption * 3) / 2)
    award.winners.forEach((winner, index) => {
      const y = startY + offset + Math.floor(index / columns) * (cellHeight + gap)
      const rowLength = Math.min(columns, award.winners.length - Math.floor(index / columns) * columns)
      const center = width / 2 + (index % columns - (rowLength - 1) / 2) * (cellWidth + gap)
      const x = center - size / 2
      const { image, crop } = portraits[index]
      ctx.textAlign = "center"
      if (image) {
        cropPhoto(ctx, image, crop, x, y, size, size)
      } else {
        ctx.fillStyle = color.panel
        ctx.fillRect(x, y, size, size)
        text(ctx, getInitials(winner.username), center, y + size * 0.65, size * 0.8, color.brand, size * 0.42, true)
      }
      text(ctx, winner.username, center, y + size + caption, cellWidth, color.foreground, caption)
      text(ctx, lancesWinnerScore(award.type, winner), center, y + size + caption * 2, cellWidth, color.highlight, caption * 0.8)
      const detail = lancesWinnerDetail(winner)
      if (detail) text(ctx, detail, center, y + size + caption * 3, cellWidth, color.foreground, caption * 0.75)
    })
    ctx.textAlign = "left"
  } else {
    const artTop = top + 118
    const artHeight = story ? 640 : 455
    if (cover && summary.cover) cropPhoto(ctx, cover, summary.cover, inset, artTop, body, artHeight)
    const lines = headlineLines(editionLabel(summary))
    const titleSize = story ? 164 : 142
    const titleBottom = artTop + artHeight - 36
    if (cover) {
      const gradient = ctx.createLinearGradient(0, artTop, 0, artTop + artHeight)
      gradient.addColorStop(0, "transparent")
      gradient.addColorStop(0.58, token("background", 0.74))
      gradient.addColorStop(1, color.background)
      ctx.fillStyle = gradient
      ctx.fillRect(inset, artTop, body, artHeight)
    }
    lines.forEach((line, index) => {
      const last = index === lines.length - 1
      text(ctx, line, inset, titleBottom - (lines.length - index - 1) * titleSize,
        body, last ? color.brand : color.foreground, titleSize, true)
    })
    divider(ctx, titleBottom + 22, color.brand)
    text(ctx, name, inset, titleBottom + 80, body, color.foreground, 46)
    const statsY = titleBottom + (story ? 262 : 230)
    lancesShareStats(summary).forEach(({ value, label }, index) => {
      const x = inset + index * body / 3
      text(ctx, value, x, statsY, body / 3 - 20, color.brand, 118, true)
      text(ctx, label, x, statsY + 46, body / 3 - 20, color.foreground, 33)
    })
    divider(ctx, statsY + 88, color.border)
    const awards = summary.awards.filter(({ winners }) => winners.length)
    const awardsY = statsY + 145
    const columns = story ? 2 : 4
    const rowHeight = story ? 140 : 106
    const cellWidth = body / columns - 16
    awards.forEach(({ type, winners }, index) => {
      const x = inset + index % columns * body / columns
      const y = awardsY + Math.floor(index / columns) * rowHeight
      text(ctx, awardTypeLabel[type].toLocaleUpperCase("pt-BR"), x, y, cellWidth, color.highlight, story ? 28 : 24)
      const names = winners.map(({ username }) => username)
      ctx.font = '700 28px "Geist Variable", sans-serif'
      const fullNames = names.join(" e ")
      const nameLine = ctx.measureText(fullNames).width <= cellWidth
        ? fullNames
        : names.map((username) => username.trim().split(/\s+/)[0]).join(" e ")
      compactText(ctx, nameLine, x, y + 31, cellWidth, color.foreground, 28)
      const lead = winners[0]
      const detail = winners.length === 1 || type === "MAIS_PRESENTE" ? lancesWinnerDetail(lead) : null
      text(ctx, lancesWinnerScore(type, lead), x, y + 58, cellWidth, color.foreground, 22)
      if (detail) text(ctx, detail, x, y + 83, cellWidth, color.foreground, 22)
    })
  }

  const period = editionPeriod(summary)
  text(ctx, award ? `${editionLabel(summary)} · ${period}` : period,
    inset, canvas.height - (story ? 105 : 64), body, color.foreground, 26)
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  signal.throwIfAborted()
  if (!png) throw new Error("PNG indisponível")
  return new File([png], `lances-${summary.seasonId}-${card.id.replace(":", "-").toLowerCase()}-${format}.png`, { type: "image/png" })
}
