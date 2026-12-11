import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/** Emits data/files.json listing every file in public/data, for "save everything offline". */
function dataFileList(): Plugin {
  return {
    name: 'data-file-list',
    generateBundle() {
      const root = 'public/data'
      if (!existsSync(root)) return
      const files: string[] = []
      const walk = (dir: string) => readdirSync(dir).forEach((n) => {
        const p = join(dir, n)
        if (statSync(p).isDirectory()) walk(p)
        else if (n.endsWith('.json') && n !== 'files.json') files.push(relative(root, p).split('\\').join('/'))
      })
      walk(root)
      this.emitFile({ type: 'asset', fileName: 'data/files.json', source: JSON.stringify(files) })
    },
  }
}

// GitHub Pages serves the site from /<repo-name>/
export default defineConfig({
  base: '/nihongo-navi/',
  plugins: [react(), tailwindcss(), dataFileList()],
})
