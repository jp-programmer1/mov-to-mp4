import { useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, Film, Plus } from 'lucide-react'
import { useConverter } from './hooks/useConverter'
import AppMark from './components/AppMark'
import FileRow from './components/FileRow'
import QueueSummary from './components/QueueSummary'
import SettingsPanel from './components/SettingsPanel'
import { Button, Empty } from './patio-ui/react/base'

export default function App() {
  const c = useConverter()
  const [version, setVersion] = useState<string | null>(null)

  useEffect(() => {
    window.converter.getVersion().then(setVersion).catch(() => setVersion(null))
  }, [])

  if (!c.settings) {
    return (
      <div className="pui-loading mv-loading" role="status">
        <span className="pui-spinner pui-spinner--lg" aria-hidden="true" />
        Cargando
      </div>
    )
  }

  const hasPending = c.jobs.some((j) => j.status === 'pending' || j.status === 'error')
  const isEmpty = c.jobs.length === 0
  const format = c.settings.outputFormat

  return (
    <div className="mv-app">
      <header className="mv-top">
        <div className="mv-brand">
          <AppMark />
          <span className="pui-sr">Convertir MOV a {format.toUpperCase()}</span>
          <span aria-hidden="true">MOV</span>
          <ArrowRight aria-hidden="true" />
          <span aria-hidden="true" key={format} className="mv-brand__format">
            {format.toUpperCase()}
          </span>
        </div>

        {/* Con la lista vacía, la acción está en el centro de la pantalla. */}
        {!isEmpty && (
          <div className="mv-top__actions">
            <Button onClick={c.pickFiles}>
              <Plus />
              Agregar videos
            </Button>
            {c.isConverting ? (
              <Button key="cancel" variant="danger-soft" className="mv-cancel" onClick={c.cancelAll}>
                Cancelar todo
              </Button>
            ) : (
              <Button key="start" variant="primary" onClick={c.start} disabled={!hasPending}>
                Iniciar conversión
              </Button>
            )}
          </div>
        )}
      </header>

      <div className="mv-body">
        <main className="mv-main">
          {isEmpty ? (
            <Empty
              className="mv-empty"
              icon={<Film />}
              title="No hay videos en la cola"
              actions={
                <>
                  <Button variant="primary" onClick={c.pickFiles}>
                    Seleccionar archivos
                  </Button>
                  <Button variant="outline" onClick={c.chooseInputFolder}>
                    Elegir carpeta
                  </Button>
                </>
              }
            >
              Agregá archivos .mov o elegí una carpeta de entrada para listarlos automáticamente.
            </Empty>
          ) : (
            <>
              <QueueSummary jobs={c.jobs} stats={c.stats} settings={c.settings} />

              <div className="mv-listhead">
                <h2 className="pui-label-group">{c.stats.total} en cola</h2>
                <div className="mv-listhead__actions">
                  {c.stats.completed > 0 && (
                    <Button variant="ghost" size="sm" onClick={c.clearCompleted}>
                      Limpiar completados
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={c.clearAll} disabled={c.isConverting}>
                    Vaciar lista
                  </Button>
                </div>
              </div>

              <ul className="pui-list pui-list--card">
                {c.jobs.map((job) => (
                  <FileRow
                    key={job.id}
                    job={job}
                    onRemove={c.removeJob}
                    onCancel={c.cancelJob}
                    onReveal={(p) => window.converter.showInFolder(p)}
                  />
                ))}
              </ul>
            </>
          )}
        </main>

        <SettingsPanel
          settings={c.settings}
          encoder={c.encoder}
          onChange={c.updateSettings}
          onChooseInput={c.chooseInputFolder}
          onChooseOutput={c.chooseOutputFolder}
          onLoadInput={c.loadInputFolder}
        />
      </div>

      <footer className="mv-foot">
        <span>MOV to MP4{version ? ` ${version}` : ''}</span>
        <button
          type="button"
          className="mv-patio"
          onClick={() => window.converter.openPatioApps()}
          title="Abrir patioapps.com"
        >
          Parte de <strong>Patio Apps</strong>
          <ArrowUpRight aria-hidden="true" />
        </button>
      </footer>
    </div>
  )
}
