import { rolldown } from 'rolldown'
import { readFileSync, writeFileSync } from 'node:fs'
process.chdir(import.meta.dirname)
const bundle = await rolldown({ input: 'main.js' })
const { output } = await bundle.generate({ format: 'iife', minify: true })
writeFileSync(
  'AoriHighway.html',
  readFileSync('index.html', 'utf8').replace(
    /<script type="module".*?<\/script>/,
    () =>
      '<!--' +
      readFileSync('../node_modules/three/LICENSE', 'utf8') +
      '-->\n<script>' +
      output[0].code.replaceAll('</script', '<\\/script') +
      '</script>'
  )
)
await bundle.close()
