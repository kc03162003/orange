const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const root=path.resolve(__dirname,'..')
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml; charset=utf-8','.mp3':'audio/mpeg','.md':'text/plain; charset=utf-8'}
http.createServer((req,res)=>{
  let url=decodeURIComponent((req.url||'/').split('?')[0]); if(url==='/')url='/index.html'
  const file=path.resolve(root,'.'+url)
  if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end('Forbidden')}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found')}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data)})
}).listen(4173,'127.0.0.1',()=>console.log('橘子遊戲 http://127.0.0.1:4173/'))
