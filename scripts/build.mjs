import { build, context } from 'esbuild'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const config = {
  absWorkingDir: root,
  entryPoints: ['src/main.mjs'],
  bundle: true,
  minify: true,
  target: 'es2020',
  platform: 'browser',
  format: 'iife',
  outfile: 'dist/tree.js',
  assetNames: 'assets/[name]',
  legalComments: 'inline',
  loader: { '.png': 'file', '.webp': 'file', '.css': 'css' },
}
const pages = [
  ['src/index.html', 'dist/index.html'],
  ['assets/star.svg', 'dist/assets/star.svg'],
  ['assets/preview.webp', 'dist/assets/preview.webp'],
  ['THREE-LICENSE.txt', 'dist/THREE-LICENSE.txt'],
]
await mkdir(join(root, 'dist/assets'), { recursive: true })
async function copyPages() {
  await Promise.all(pages.map(([src, dest]) => copyFile(join(root, src), join(root, dest))))
}
if (process.argv.includes('--serve')) {
  const app = await context({
    ...config,
    minify: false,
    plugins: [
      {
        name: 'static-files',
        setup(builder) {
          builder.onLoad({ filter: /main\.mjs$/ }, async () => ({
            contents: await readFile(join(root, 'src/main.mjs'), 'utf8'),
            loader: 'js',
            resolveDir: join(root, 'src'),
            watchFiles: pages.map(([src]) => join(root, src)),
          }))
          builder.onEnd(copyPages)
        },
      },
    ],
  })
  await app.watch()
  const { port } = await app.serve({
    host: '127.0.0.1',
    port: Number(process.env.PORT || 5173),
    servedir: join(root, 'dist'),
  })
  console.log('http://127.0.0.1:' + port + '/')
} else {
  await build(config)
  await copyPages()
}
