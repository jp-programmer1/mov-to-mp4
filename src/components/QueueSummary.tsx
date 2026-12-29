import type { Settings, VideoJob } from '../../shared/types'
import { formatDuration, formatSize, plural, shortPath } from '../lib/format'
import { Progress } from '../patio-ui/react/base'

interface Stats {
  total: number
  completed: number
  converting: number
  pending: number
  errored: number
  globalProgress: number
}

interface Props {
  jobs: VideoJob[]
  stats: Stats
  settings: Settings
}

function describe({ jobs, stats, settings }: Props): { title: string; detail: string } {
  const { total, completed, converting, pending, errored } = stats
  const counts =
    `${completed} de ${total} completados` + (errored > 0 ? ` · ${errored} con error` : '')

  if (converting > 0) return { title: `Convirtiendo ${plural(converting, 'video', 'videos')}`, detail: counts }

  if (pending > 0) {
    if (completed > 0 || errored > 0) {
      return { title: `${pending === 1 ? 'Queda' : 'Quedan'} ${pending} por convertir`, detail: counts }
    }
    const size = jobs.reduce((sum, j) => sum + j.size, 0)
    const duration = jobs.reduce((sum, j) => sum + (j.durationSec ?? 0), 0)
    return {
      title: total === 1 ? '1 video listo para convertir' : `${total} videos listos para convertir`,
      detail: [formatSize(size), duration > 0 && `${formatDuration(duration)} de video`].filter(Boolean).join(' · '),
    }
  }

  if (errored > 0) {
    return { title: completed > 0 ? `Terminó con ${plural(errored, 'error', 'errores')}` : 'No se pudo convertir', detail: counts }
  }

  return {
    title: total === 1 ? 'Video convertido' : `${total} videos convertidos`,
    detail: settings.outputFolder
      ? `En ${shortPath(settings.outputFolder)}`
      : 'En la misma carpeta que cada original',
  }
}

/** Estado de toda la cola, con el avance global. */
export default function QueueSummary(props: Props) {
  const { stats } = props
  const { title, detail } = describe(props)
  const pct = Math.round(stats.globalProgress)
  const started = stats.converting > 0 || stats.completed > 0

  return (
    <section className="mv-summary" data-started={started || undefined} aria-label="Estado de la cola">
      <div className="mv-summary__text">
        <h1 className="pui-title" role="status">
          {title}
        </h1>
        <p className="pui-text--sm pui-num">{detail}</p>
      </div>
      {started && (
        <>
          <span className="mv-summary__pct pui-num" aria-hidden="true">
            {pct} %
          </span>
          <div className="mv-summary__bar">
            <Progress value={pct} label="Progreso global" />
          </div>
        </>
      )}
    </section>
  )
}
