// Local, read-only preview. All files and API replies are allowlisted.
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const {pages} = require('./build-lake.cjs');
const files = Object.fromEntries(pages);
const root = path.resolve(__dirname,'..');
const id = 'f0110de012345678';
const content = '湖水的颜色随光线与深度变化。下面这份笔记用一条公式和一张小表，记录清晨的观测。\n\n## 光与水深\n\n光在水中的强度可以近似表示为\n\n$$I(z)=I_0e^{-kz}$$\n\n其中 $z$ 是深度，$k$ 是衰减系数。\n\n> 记录颜色时，记得标注观测时间和天气。\n\n<details><summary>查看观测记录</summary>早上七点，微风，水面呈浅蓝色。</details>\n\n```html\n<strong>示例</strong>\n```';
const doc = {id, title:'山湖观察笔记', content, size:Buffer.byteLength(content),format:'mixed',updatedAt:'2026-12-14T00:00:00Z'};
const routes = {'/':'main','/feedback':'main','/note/':'note','/tbl/':'tbl','/mk/':'mk',['/d/'+id]:'document',['/d/'+id+'/pre']:'document'};
const links = {'https://note.lernicks.cn':'/note/', 'https://tbl.lernicks.cn':'/tbl/', 'https://mk.lernicks.cn':'/mk/', 'https://lernicks.cn':'/'};
function serve(req,res) {
  const uri = new URL(req.url,'http://localhost').pathname;
  function send(body,type='application/json',status=200) {
    res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store'});
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  }
  if (!['GET','HEAD'].includes(req.method)) return send({message:'本地预览不保存数据'},undefined,403);
  if (uri === '/api/status') return send({ok:true,usedBytes:25248000,maxBytes:req.headers.referer?.includes('/tbl/')?3221225472:524288000,uploadCount:37,documentCount:124,maxFileBytes:10485760});
  if (uri === '/api/feedback') return send({ok:true,items:[],feedback:[]});
  if (/^\/api\/notes\/[^/]+\/meta$/.test(uri)) return send({ok:true,exists:false});
  if (uri === '/raw/'+id) return send(content,'text/plain; charset=utf-8');
  const asset = uri.match(/^\/mk-assets\/[^/]+\/(markdown-it\.min\.js|purify\.min\.js|html-support\.js|katex\.min\.(?:js|css)|auto-render\.min\.js|fonts\/[\w-]+\.woff2?)$/);
  if (asset) {
    const name = asset[1];
    const file = path.join(root,path.dirname(files.mk),/^(purify|html-support)/.test(name)?'':'vendor',name);
    if (fs.existsSync(file)) return send(fs.readFileSync(file),name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'font/woff2');
  }
  const site = routes[uri];
  if (!site || !Object.hasOwn(routes,uri)) return send({message:'本地预览没有此页面'},undefined,404);
  let html = fs.readFileSync(path.join(root,files[site]),'utf8')
    .replace('<!-- MK_DOCUMENT_DATA -->', () => '<script type="application/json" id="mk-document">'+JSON.stringify(doc).replaceAll('<','\\u003c')+'</script>');
  if (site==='document'||site==='mk') html=html.replaceAll('href="/"','href="/mk/"').replace("create.href = '/';","create.href = '/mk/';");
  if (site==='tbl') html=html.replaceAll('href="/"','href="/tbl/"');
  for (const [host,local] of Object.entries(links)) html = html.replaceAll(host+'/#',local+'#').replaceAll(host,local);
  send(html,'text/html; charset=utf-8');
}
if (require.main === module) {
  const server = http.createServer(serve);
  server.listen(18842,'127.0.0.1',()=>console.log('Local preview http://127.0.0.1:18842/'));
}
module.exports = {serve,id,content};
