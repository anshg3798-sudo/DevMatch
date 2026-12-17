import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { Scanner } from '@tailwindcss/oxide'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve, extname } from 'node:path'

// The WASM scanner can read supplied content even when filesystem scanning returns nothing.
function utilitySources() {
  return {
    name: 'devmatch-utility-sources',
    enforce: 'pre',
    transform(css, id) {
      if (id.split('?')[0].replaceAll('\\', '/') !== resolve('src/index.css').replaceAll('\\', '/')) return
      const files = ['index.html', ...readdirSync('src', { recursive: true })
        .filter(name => /\.[jt]sx?$/.test(name)).map(name => resolve('src', name))]
      const scanner = new Scanner({ sources: [] })
      const classes = scanner.scanFiles(files.map(file => {
        this.addWatchFile(resolve(file))
        return { content: readFileSync(file, 'utf8'), extension: extname(file).slice(1) }
      })).filter(token => !/["\\{};]/.test(token))
      return css + '\n@source inline("' + classes.join(' ') + '");'
    },
  }
}

export default defineConfig({
  plugins: [
    utilitySources(), react(), tailwindcss(),
    {
      name: 'deployment-revision',
      apply: 'build',
      transformIndexHtml() {
        const sha = process.env.VERCEL_GIT_COMMIT_SHA
        if (!/^[a-f0-9]{40}$/i.test(sha || '')) return []
        return [{ tag: 'meta', attrs: { name: 'devmatch-revision', content: sha.slice(0, 12) } }]
      },
    },
  ],
})
