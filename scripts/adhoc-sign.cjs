// Firma ad-hoc de la app de macOS (sin cuenta de desarrollador de Apple).
// Sin esto el bundle queda con la firma parcial del binario de Electron y,
// al bajarlo de internet, macOS dice que "está dañado" sin opción de abrirlo.
// Si hay un certificado real, electron-builder vuelve a firmar después de este paso.
const { execFileSync } = require('node:child_process')
const path = require('node:path')

exports.default = async function adhocSign({ electronPlatformName, appOutDir, packager }) {
  if (electronPlatformName !== 'darwin' || process.platform !== 'darwin') return

  const app = path.join(appOutDir, `${packager.appInfo.productFilename}.app`)
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' })
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' })
}
