import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'

// Bundle the preview as one file so file:// needs no module or asset requests.
const { output } = await build({
  build: {
    write: false,
    assetsInlineLimit: Infinity,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const js = output.find((file) => file.type === 'chunk').code
const css = output.find((file) => file.fileName.endsWith('.css')).source
let html = readFileSync('index.html', 'utf8')
  .replace('</head>', () => '<style>' + css + '</style></head>')
  .replace(/<script type="module".*?<\/script>/, () =>
    '<script type="module">' + js.replace(/<\/script/gi, '<\\/script') + '</script>')
html = html.replace(/\/((?:kopi|cups)\.glb|(?:cup-\d|beans|kebun)\.webp)/g, (_, file) => {
  const mime = file.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp'
  return 'data:' + mime + ';base64,' + readFileSync('public/' + file).toString('base64')
})
writeFileSync('Buka Sela Kopi.html', html)
