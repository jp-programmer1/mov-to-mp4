import { Check, CircleAlert, Film, FolderOpen, X } from 'lucide-react'
import type { JobStatus, VideoJob } from '../../shared/types'
import { baseName, explainError, formatDuration, formatEta, formatSize, formatSpeed } from '../lib/format'
import { Badge, Button, IconButton, Progress, type Tone } from '../patio-ui/react/base'

interface Props {
  job: VideoJob
  onRemove: (id: string) => void
  onCancel: (id: string) => void
  onReveal: (path: string) => void
}

const STATUS: Record<JobStatus, { label: string; tone?: Tone; Icon: typeof Film }> = {
  pending: { label: 'Pendiente', Icon: Film },
  converting: { label: 'Convirtiendo', tone: 'info', Icon: Film },
  completed: { label: 'Completado', tone: 'ok', Icon: Check },
  error: { label: 'Error', tone: 'danger', Icon: CircleAlert },
}

export default function FileRow({ job, onRemove, onCancel, onReveal }: Props) {
  const { label, tone, Icon } = STATUS[job.status]
  const eta = formatEta(job.etaSec)

  return (
    <li className="mv-row" data-status={job.status}>
      <span className="mv-row__icon" aria-hidden="true">
        <Icon />
      </span>

      <span className="mv-row__name" title={job.inputPath}>
        {job.fileName}
      </span>

      <span className="mv-row__status">
        <Badge tone={tone}>{label}</Badge>
      </span>

      <div className="mv-row__meta pui-num">
        <span>{formatSize(job.size)}</span>
        <span>{formatDuration(job.durationSec)}</span>
        {job.status === 'converting' && (
          <>
            <span className="mv-row__pct">{Math.round(job.progress)} %</span>
            {eta && <span>{eta === '1 s' ? 'Falta' : 'Faltan'} {eta}</span>}
            {job.speed != null && (
              <span className="mv-row__extra" title="Velocidad de conversión">
                {formatSpeed(job.speed, 1)}
              </span>
            )}
          </>
        )}
        {job.status === 'completed' && job.outputPath && (
          <span className="mv-row__extra pui-truncate" title={job.outputPath}>
            {baseName(job.outputPath)}
          </span>
        )}
      </div>

      <div className="mv-row__action">
        {job.status === 'converting' ? (
          <IconButton label={`Cancelar ${job.fileName}`} title="Cancelar" onClick={() => onCancel(job.id)}>
            <X />
          </IconButton>
        ) : job.status === 'completed' && job.outputPath ? (
          <Button
            variant="ghost"
            size="sm"
            title="Mostrar archivo en su carpeta"
            onClick={() => onReveal(job.outputPath!)}
          >
            <FolderOpen />
            Mostrar
          </Button>
        ) : (
          <IconButton label={`Quitar ${job.fileName}`} title="Quitar de la lista" onClick={() => onRemove(job.id)}>
            <X />
          </IconButton>
        )}
      </div>

      {job.status === 'error' && job.error && (
        <p className="mv-row__error" title={job.error}>
          {explainError(job.error)}
        </p>
      )}

      {job.status === 'converting' && (
        <div className="mv-row__bar">
          <Progress value={job.progress} label={`Avance de ${job.fileName}`} thin />
        </div>
      )}
    </li>
  )
}
