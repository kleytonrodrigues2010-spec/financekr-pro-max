import { copyFileSync, existsSync } from 'node:fs'
// GitHub Pages: rotas diretas caem no 404.html, que é o próprio app (SPA)
if (existsSync('dist/index.html')) copyFileSync('dist/index.html', 'dist/404.html')
console.log('postbuild: dist/404.html pronto para GitHub Pages')
