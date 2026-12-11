// Build and publish dist/ to the gh-pages branch (GitHub Pages: deploy from branch).
// Usage: npm run deploy
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'

const run = (cmd, cwd) => execSync(cmd, { stdio: 'inherit', cwd })
const remote = execSync('git remote get-url origin').toString().trim()

run('npm run build') // also runs postbuild: scripts/build-sw.mjs (SW precache list, offline packs)
run('node scripts/build-pages.mjs') // static word pages in dist/w + dist/sitemap-words.xml
writeFileSync('dist/.nojekyll', '')
// SPA fallback: unknown paths load the app (routes use #, so this is only a safety net).
execSync(process.platform === 'win32' ? 'copy dist\\index.html dist\\404.html' : 'cp dist/index.html dist/404.html')

run('git init -q -b gh-pages', 'dist')
run('git add -A', 'dist')
run('git -c user.name="nihongo-navi deploy" -c user.email="deploy@users.noreply.github.com" commit -q -m "Deploy"', 'dist')
run(`git push -f ${remote} gh-pages`, 'dist')
console.log('Published to gh-pages.')
