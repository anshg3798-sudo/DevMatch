import fs from 'node:fs'
import assert from 'node:assert/strict'
const css = fs.readdirSync('dist/assets').filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync('dist/assets/'+f,'utf8')).join('')
for(const selector of ['.flex{','.grid{','.bg-slate-950{','.bg-zinc-950{','.text-white{','.lg\\:flex-row','.rounded-2xl{','.min-h-screen{','.px-6{','.fade-up{']){
  assert.ok(css.includes(selector),'Missing '+selector)
}
console.log('10 CSS checks passed')
