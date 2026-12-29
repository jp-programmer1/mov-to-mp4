const number = (value: number, decimals: number) =>
  value.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

/** Format a byte count into a human-readable string. */
export function formatSize(bytes: number): string {
  if (!bytes || bytes < 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let i = 0
  while (value >= 1024 && i < units.length - 1) {
    value /= 1024
    i += 1
  }
  return `${number(value, value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

/** Format a duration in seconds as H:MM:SS or M:SS. */
export function formatDuration(sec: number | null): string {
  if (sec == null || !Number.isFinite(sec)) return '—'
  const total = Math.round(sec)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const pad = (n: number) => n.toString().padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

/** Format estimated time remaining, kept short. Null when it isn't known yet. */
export function formatEta(sec: number | null): string | null {
  if (sec == null || !Number.isFinite(sec) || sec < 0) return null
  const total = Math.max(1, Math.round(sec))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  if (h > 0) return `${h} h ${m} min`
  if (m > 0) return `${m} min ${s} s`
  return `${s} s`
}

/** Encoding or playback speed: 1, 1,5, 0,25… followed by ×. */
export function formatSpeed(speed: number, maxDecimals = 2): string {
  return `${speed.toLocaleString('es-AR', { maximumFractionDigits: maxDecimals })}×`
}

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

/** Last part of a path, on macOS, Windows or Linux. */
export function baseName(p: string): string {
  return p.split(/[\\/]/).pop() || p
}

/** Last two folders of a long path; the full one goes in the tooltip. */
export function shortPath(p: string): string {
  const parts = p.split(/[\\/]/).filter(Boolean)
  return parts.length > 2 ? `…/${parts.slice(-2).join('/')}` : p
}

/** FFmpeg errors come in English; explain the common ones and leave the rest as they are. */
const KNOWN_ERRORS: [RegExp, string][] = [
  [/no space left/i, 'No queda espacio en el disco de la carpeta de salida.'],
  [/permission denied|operation not permitted|read-only file system|EACCES|EPERM|EROFS/i, 'No hay permiso para leer el video o para guardar en la carpeta de salida.'],
  [/no such file or directory|ENOENT/i, 'No se encontró el video o la carpeta de salida.'],
  [/invalid data found|moov atom not found/i, 'El archivo está dañado o no es un video .mov válido.'],
]

export function explainError(message: string): string {
  return KNOWN_ERRORS.find(([pattern]) => pattern.test(message))?.[1] ?? message
}
