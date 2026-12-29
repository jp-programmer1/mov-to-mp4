import { app, BrowserWindow, ipcMain, dialog, nativeTheme, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { ConversionManager } from './converter'
import { probeDuration, getGpuEncoder, encoderLabel } from './ffmpeg'
import { loadSettings, saveSettings } from './settings'
import type {
  EncoderInfo,
  PickedFile,
  ProgressUpdate,
  Settings,
  VideoJob,
} from '../shared/types'

// vite-plugin-electron builds the main process as CommonJS, so __dirname is
// available and points at dist-electron/ in a build.
process.env.APP_ROOT = path.join(__dirname, '..')
const VITE_DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL
const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

const PATIO_APPS_URL = 'https://patioapps.com'

const SUPPORTED_EXTENSIONS = ['.mov'] // Extend here for future formats (avi, mkv, webm...)

let mainWindow: BrowserWindow | null = null
let manager: ConversionManager | null = null

/** Same color as the page (--pui-bg), so the window doesn't flash while it loads. */
function windowBackground(): string {
  return nativeTheme.shouldUseDarkColors ? '#11140f' : '#ffffff'
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1040,
    height: 760,
    minWidth: 720,
    minHeight: 520,
    title: 'MOV to MP4',
    backgroundColor: windowBackground(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  // On macOS the app stays open without a window: don't send progress to a closed one.
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  manager = new ConversionManager((update: ProgressUpdate) => {
    mainWindow?.webContents.send('conversion:progress', update)
  })

  if (VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

async function buildPickedFile(inputPath: string): Promise<PickedFile> {
  let size = 0
  try {
    size = fs.statSync(inputPath).size
  } catch {
    /* ignore */
  }
  const durationSec = await probeDuration(inputPath)
  return {
    inputPath,
    fileName: path.basename(inputPath),
    size,
    durationSec,
  }
}

function registerIpc(): void {
  ipcMain.handle('files:pick', async (): Promise<PickedFile[]> => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: 'Elegí archivos .mov',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Videos QuickTime', extensions: ['mov'] }],
    })
    if (result.canceled) return []
    return Promise.all(result.filePaths.map(buildPickedFile))
  })

  ipcMain.handle('folder:pick', async (_e, _kind: 'input' | 'output'): Promise<string | null> => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      title: 'Elegí una carpeta',
      properties: ['openDirectory', 'createDirectory'],
    })
    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })

  ipcMain.handle('folder:list', async (_e, folderPath: string): Promise<PickedFile[]> => {
    let entries: string[] = []
    try {
      entries = fs.readdirSync(folderPath)
    } catch {
      return []
    }
    const matches = entries.filter((name) =>
      SUPPORTED_EXTENSIONS.includes(path.extname(name).toLowerCase()),
    )
    return Promise.all(matches.map((name) => buildPickedFile(path.join(folderPath, name))))
  })

  ipcMain.handle('settings:get', (): Settings => loadSettings())
  ipcMain.handle('settings:save', (_e, settings: Settings): Settings => saveSettings(settings))

  ipcMain.handle('encoder:info', async (_e, useGpu: boolean): Promise<EncoderInfo> => {
    const gpuEncoder = await getGpuEncoder()
    const gpuAvailable = gpuEncoder !== null
    const usingGpu = gpuAvailable && useGpu
    return {
      gpuAvailable,
      usingGpu,
      label: encoderLabel(usingGpu ? gpuEncoder : null),
    }
  })

  ipcMain.handle('conversion:start', async (_e, jobs: VideoJob[], settings: Settings) => {
    const wantGpu = settings.outputFormat !== 'gif' && settings.useGpu
    const gpuEncoder = wantGpu ? await getGpuEncoder() : null
    const effective: Settings = { ...settings, useGpu: gpuEncoder !== null }
    manager?.start(jobs, effective, gpuEncoder)
  })

  ipcMain.handle('conversion:cancelAll', () => manager?.cancelAll())
  ipcMain.handle('conversion:cancelJob', (_e, id: string) => manager?.cancelJob(id))

  ipcMain.handle('shell:openPath', async (_e, targetPath: string) => {
    await shell.openPath(targetPath)
  })
  ipcMain.handle('shell:showInFolder', (_e, targetPath: string) => {
    shell.showItemInFolder(targetPath)
  })

  // Fixed URL on purpose: the renderer can't ask to open arbitrary links.
  ipcMain.handle('shell:openPatioApps', async () => {
    await shell.openExternal(PATIO_APPS_URL)
  })

  ipcMain.handle('app:version', (): string => app.getVersion())
}

app.setAboutPanelOptions({
  applicationName: 'MOV to MP4',
  applicationVersion: app.getVersion(),
  credits: 'Una app de Patio Apps, hecha en Mendoza.\npatioapps.com',
  copyright: '© 2026 Patio Apps',
  website: PATIO_APPS_URL,
})

app.whenReady().then(() => {
  nativeTheme.on('updated', () => {
    for (const win of BrowserWindow.getAllWindows()) win.setBackgroundColor(windowBackground())
  })

  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  manager?.cancelAll()
  if (process.platform !== 'darwin') app.quit()
})
