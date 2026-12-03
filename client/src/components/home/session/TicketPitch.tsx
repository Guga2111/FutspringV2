interface TicketPitchProps {
  teams: number
  players: number
  confirmed: number
  isConfirmed: boolean
}

function formation(players: number) {
  if (players <= 3) return [players]
  const count = players <= 4 ? 2 : players <= 9 ? 3 : 4
  const lines = Array<number>(count).fill(Math.floor(players / count))
  const remainder = players % count
  const middle = Math.floor(count / 2)
  if (remainder === 1) lines[count % 2 ? middle : 0]++
  if (remainder >= 2) {
    lines[0]++
    lines[count - 1]++
    if (remainder === 3) lines[middle]++
  }
  return lines
}

export function TicketPitch({ teams, players, confirmed, isConfirmed }: TicketPitchProps) {
  const lines = formation(players)
  const radius = players <= 6 ? 6.5 : players <= 11 ? 5 : 4
  const field = [true, false].flatMap((top) => lines.flatMap((line, index) => {
    const offset = lines.length === 1 ? 18 : index * 38 / (lines.length - 1)
    return Array.from({ length: line }, (_, player) => ({
      x: line === 1 ? 50 : 16 + player * 68 / (line - 1),
      y: top ? 28 + offset : 132 - offset,
    }))
  }))
  const waiting = Math.max(0, teams - 2)
  const shown = Math.min(2, waiting)
  const bench = Array.from({ length: shown }, (_, team) =>
    Array.from({ length: players }, (_, player) => ({
      x: 124 + team * 30,
      y: 14 + player * 132 / (players - 1),
    })),
  ).flat()
  const slots = [...field, ...bench]
  const mySlot = isConfirmed ? Math.min(confirmed, slots.length) - 1 : -1

  return (
    <div className="flex h-full min-w-0 flex-col items-center gap-1.5">
      <svg
        className="block h-full min-h-0 w-auto max-w-full flex-1"
        viewBox={`0 0 ${shown ? 136 + (shown - 1) * 30 : 100} 160`}
        role="img"
        aria-label={`${confirmed} de ${teams * players} vagas preenchidas. ${teams} times de ${players} jogadores de linha`}
      >
        <g className="fill-none stroke-input opacity-55" strokeWidth={1.2}>
          <rect x="2" y="2" width="96" height="156" rx="8" />
          <path d="M2 80h96 M30 2v16h40V2 M30 158v-16h40v16 M40 2v6h20V2 M40 158v-6h20v6" />
          <circle cx="50" cy="80" r="13" />
          {shown > 0 && <line x1="108" y1="6" x2="108" y2="154" strokeDasharray="2 3" />}
        </g>
        <g className="fill-input opacity-25">
          <circle cx="50" cy="11" r="5" />
          <circle cx="50" cy="149" r="5" />
        </g>
        {slots.map(({ x, y }, i) => (
          i < confirmed ? (
            <circle key={i} cx={x} cy={y} r={radius} strokeWidth={2}
              className={i === mySlot ? "home-pitch-me fill-highlight stroke-card-elevated" : "fill-brand stroke-card-elevated"} />
          ) : (
            <circle key={i} cx={x} cy={y} r={radius - .5} strokeWidth={1.4} strokeDasharray="2.5 2.5"
              className="fill-none stroke-input" />
          )
        ))}
      </svg>
      {waiting > 0 && (
        <span className="whitespace-nowrap text-[11px] leading-[14px] text-muted-foreground">
          {shown < waiting ? `${shown} de ${waiting} na espera` : waiting === 1 ? "1 time na espera" : "2 times na espera"}
        </span>
      )}
    </div>
  )
}
