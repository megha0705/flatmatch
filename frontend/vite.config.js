import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function isWsl() {
  if (process.env.WSL_DISTRO_NAME) return true
  try {
    return /microsoft/i.test(fs.readFileSync('/proc/version', 'utf8'))
  } catch {
    return false
  }
}

// On WSL, a backend started on Windows is not reachable through localhost;
// it is bound to the Windows host, which is the default gateway from WSL.
function getWslHostIp() {
  try {
    const route = fs.readFileSync('/proc/net/route', 'utf8')
    const defaultRoute = route
      .split('\n')
      .slice(1)
      .map((line) => line.trim().split(/\s+/))
      .find((fields) => fields[1] === '00000000')
    if (!defaultRoute) return null
    const hex = defaultRoute[2]
    if (!hex || hex.length !== 8) return null
    return [hex.slice(6, 8), hex.slice(4, 6), hex.slice(2, 4), hex.slice(0, 2)]
      .map((part) => parseInt(part, 16))
      .join('.')
  } catch {
    return null
  }
}

function getApiProxyTarget() {
  if (process.env.VITE_API_PROXY_TARGET) return process.env.VITE_API_PROXY_TARGET
  if (isWsl()) {
    const hostIp = getWslHostIp()
    if (hostIp) return `http://${hostIp}:8080`
  }
  return 'http://localhost:8080'
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: false,
    host: true,
    proxy: {
      '/api': {
        target: getApiProxyTarget(),
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
