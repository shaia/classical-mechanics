import fs from 'node:fs'
import path from 'node:path'
let count=0
const pages=fs.readdirSync('dist',{recursive:true}).filter(f=>f.endsWith('.html'))
for(const page of pages){
 const html=fs.readFileSync(path.join('dist',page),'utf8')
 if(!html.includes('lang="he"')||!html.includes('dir="rtl"'))throw Error(page)
 for(const [,href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]+)"/g)){
  const url=new URL(href,'http://localhost/'+page.replaceAll('\\','/'))
  if(url.hostname!=='localhost')continue
  const dest=path.join('dist',decodeURIComponent(url.pathname),url.pathname.endsWith('/')?'index.html':'')
  if(!fs.existsSync(dest)) throw Error(page+' -> '+href)
  count++
 }
}
console.log({pages:pages.length,links:count})
