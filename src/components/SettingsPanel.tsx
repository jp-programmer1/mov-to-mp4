import { Folder, Minus, Plus } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import type { EncoderInfo, OutputFormat, Quality, Settings } from '../../shared/types'
import { formatSpeed, shortPath } from '../lib/format'
import { Choice, IconButton } from '../patio-ui/react/base'
import { Segmented } from '../patio-ui/react/inputs'

interface Props {
  settings: Settings
  encoder: EncoderInfo | null
  onChange: (partial: Partial<Settings>) => void
  onChooseInput: () => void
  onChooseOutput: () => void
  onLoadInput: () => void
}

const QUALITY_OPTIONS: { value: Quality; label: string }[] = [
  { value: 'high', label: 'Alta' },
  { value: 'medium', label: 'Media' },
  { value: 'low', label: 'Baja' },
]

const FORMAT_OPTIONS: { value: OutputFormat; label: string }[] = [
  { value: 'mp4', label: 'MP4' },
  { value: 'gif', label: 'GIF' },
]

const GIF_SPEED_PRESETS = [0.5, 1, 1.5, 2, 3]
const GIF_SPEED_MIN = 0.25
const GIF_SPEED_MAX = 4
const MAX_CONCURRENT = 8

function FolderField({
  label,
  value,
  fallback,
  onChoose,
  extra,
}: {
  label: string
  value: string | null
  fallback: string
  onChoose: () => void
  extra?: ReactNode
}) {
  return (
    <div className="pui-field">
      <div className="pui-field__label">
        {label}
        {extra}
      </div>
      <button
        type="button"
        className="pui-input pui-input--sm mv-folder"
        aria-label={`${label}: ${value ?? fallback}. Elegir`}
        title={value ?? undefined}
        onClick={onChoose}
      >
        <Folder aria-hidden="true" />
        <span className="mv-folder__path" data-empty={!value || undefined}>
          {value ? shortPath(value) : fallback}
        </span>
        <span className="mv-folder__cta">Elegir</span>
      </button>
    </div>
  )
}

export default function SettingsPanel({
  settings,
  encoder,
  onChange,
  onChooseInput,
  onChooseOutput,
  onLoadInput,
}: Props) {
  const isGif = settings.outputFormat === 'gif'
  const gifSpeed = settings.gifSpeed ?? 1
  const gpuMissing = encoder ? !encoder.gpuAvailable : false
  const speedFill = ((gifSpeed - GIF_SPEED_MIN) / (GIF_SPEED_MAX - GIF_SPEED_MIN)) * 100

  return (
    <aside className="mv-settings" aria-labelledby="mv-settings-title">
      <h2 className="pui-title pui-title--sm" id="mv-settings-title">
        Configuración
      </h2>

      <div className="pui-field">
        <span className="pui-field__label">Formato de salida</span>
        <Segmented
          block
          label="Formato de salida"
          options={FORMAT_OPTIONS}
          value={settings.outputFormat}
          onChange={(outputFormat) => onChange({ outputFormat })}
        />
      </div>

      {isGif && (
        <div className="pui-field">
          <label className="pui-field__label" htmlFor="mv-gif-speed">
            Velocidad del GIF
            <span className="pui-num">{formatSpeed(gifSpeed)}</span>
          </label>
          <input
            id="mv-gif-speed"
            className="pui-range"
            type="range"
            min={GIF_SPEED_MIN}
            max={GIF_SPEED_MAX}
            step={0.25}
            value={gifSpeed}
            aria-valuetext={formatSpeed(gifSpeed)}
            style={{ '--_p': `${speedFill}%` } as CSSProperties}
            onChange={(e) => onChange({ gifSpeed: Number(e.target.value) })}
          />
          <div className="mv-presets" role="group" aria-label="Velocidades frecuentes">
            {GIF_SPEED_PRESETS.map((speed) => (
              <button
                key={speed}
                type="button"
                className="pui-chip pui-num"
                aria-pressed={gifSpeed === speed}
                onClick={() => onChange({ gifSpeed: speed })}
              >
                {formatSpeed(speed)}
              </button>
            ))}
          </div>
          <p className="pui-field__hint">
            Más de 1× lo acelera y menos de 1× lo hace más lento. El original no cambia.
          </p>
        </div>
      )}

      <div className="pui-field">
        <span className="pui-field__label">Calidad de exportación</span>
        <Segmented
          block
          label="Calidad de exportación"
          options={QUALITY_OPTIONS}
          value={settings.quality}
          onChange={(quality) => onChange({ quality })}
        />
        {isGif && (
          <p className="pui-field__hint">En GIF define la resolución, los fotogramas y los colores.</p>
        )}
      </div>

      <FolderField
        label="Carpeta de entrada"
        value={settings.inputFolder}
        fallback="Sin configurar"
        onChoose={onChooseInput}
        extra={
          settings.inputFolder && (
            <button
              type="button"
              className="pui-link mv-link"
              title="Volver a listar los videos de la carpeta"
              onClick={onLoadInput}
            >
              Volver a listar
            </button>
          )
        }
      />

      <FolderField
        label="Carpeta de salida"
        value={settings.outputFolder}
        fallback="La misma de cada video"
        onChoose={onChooseOutput}
      />

      <div className="mv-options">
        <div className="mv-option">
          <span id="mv-concurrent">Conversiones simultáneas</span>
          <div className="pui-stepper" role="group" aria-labelledby="mv-concurrent">
            <IconButton
              label="Una menos"
              disabled={settings.maxConcurrent <= 1}
              onClick={() => onChange({ maxConcurrent: Math.max(1, settings.maxConcurrent - 1) })}
            >
              <Minus />
            </IconButton>
            <span className="pui-stepper__value" aria-live="polite">
              {settings.maxConcurrent}
            </span>
            <IconButton
              label="Una más"
              disabled={settings.maxConcurrent >= MAX_CONCURRENT}
              onClick={() =>
                onChange({ maxConcurrent: Math.min(MAX_CONCURRENT, settings.maxConcurrent + 1) })
              }
            >
              <Plus />
            </IconButton>
          </div>
        </div>

        <Choice
          type="switch"
          checked={settings.overwrite}
          onChange={(e) => onChange({ overwrite: e.target.checked })}
        >
          Reemplazar archivos existentes
        </Choice>

        <Choice
          type="switch"
          checked={settings.useGpu}
          disabled={isGif || gpuMissing}
          hint={
            isGif
              ? 'Los GIF se convierten con la CPU'
              : gpuMissing
                ? 'No disponible en este equipo'
                : undefined
          }
          onChange={(e) => onChange({ useGpu: e.target.checked })}
        >
          Usar aceleración por GPU
        </Choice>
      </div>

      {(isGif || encoder) && (
        <p className="mv-engine">
          Motor: <strong>{isGif ? 'GIF · paleta (CPU)' : encoder?.label}</strong>
        </p>
      )}
    </aside>
  )
}
