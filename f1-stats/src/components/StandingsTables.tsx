import type { DriverRow, TeamRow } from '../lib/standings'

// Due tabelle quasi uguali: la barra verticale colorata richiama il colore della squadra.

const gainedLabel = (gained: number) => (gained > 0 ? `+${gained}` : '–')

const th = 'px-3 py-2 text-left text-sm font-normal text-cronometro'

export function DriversTable({ rows }: { rows: DriverRow[] }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-linea bg-grafite">
      <table className="w-full">
        <caption className="sr-only">Classifica piloti dopo questa gara</caption>
        <thead>
          <tr className="border-b border-linea">
            <th scope="col" className={th}>Pos.</th>
            <th scope="col" className={th}>Pilota</th>
            <th scope="col" className={`${th} text-right`}>Punti</th>
            <th scope="col" className={`${th} text-right`}>Gara</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.number} className="border-b border-linea last:border-b-0">
              <td className="w-12 px-3 py-2 font-display text-xl">{r.position}</td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-3">
                  <span
                    className="h-9 w-1 shrink-0 rounded-sm"
                    style={{ backgroundColor: r.colour }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="truncate font-medium">{r.name}</div>
                    <div className="truncate text-sm text-cronometro">{r.team}</div>
                  </div>
                </div>
              </td>
              <td className="px-3 py-2 text-right font-display text-2xl tabular-nums">{r.points}</td>
              <td className="px-3 py-2 text-right tabular-nums text-cronometro">{gainedLabel(r.gained)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function TeamsTable({ rows }: { rows: TeamRow[] }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-linea bg-grafite">
      <table className="w-full">
        <caption className="sr-only">Classifica costruttori dopo questa gara</caption>
        <thead>
          <tr className="border-b border-linea">
            <th scope="col" className={th}>Pos.</th>
            <th scope="col" className={th}>Scuderia</th>
            <th scope="col" className={`${th} text-right`}>Punti</th>
            <th scope="col" className={`${th} text-right`}>Gara</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-b border-linea last:border-b-0">
              <td className="w-12 px-3 py-2 font-display text-xl">{r.position}</td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-3">
                  <span
                    className="h-6 w-1 shrink-0 rounded-sm"
                    style={{ backgroundColor: r.colour }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">{r.name}</span>
                </div>
              </td>
              <td className="px-3 py-2 text-right font-display text-2xl tabular-nums">{r.points}</td>
              <td className="px-3 py-2 text-right tabular-nums text-cronometro">{gainedLabel(r.gained)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
