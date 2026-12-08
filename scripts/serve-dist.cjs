// node scripts/serve-dist.cjs [dir=dist] [port=8791] : local static server for measuring and QA (gzip text, directory index, long cache on /img and /_astro)
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const dir=process.argv[2]||require("path").join(__dirname,"..","dist"),port=process.argv[3]||8791;
const T={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.ico':'image/x-icon','.json':'application/json','.webmanifest':'application/manifest+json','.txt':'text/plain','.xml':'application/xml'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);let f=path.join(dir,p);
 try{if(fs.statSync(f).isDirectory())f=path.join(f,'index.html')}catch{ }
 if(!fs.existsSync(f)){r.writeHead(404);return r.end('nf')}
 const ext=path.extname(f),ct=T[ext]||'application/octet-stream';let b=fs.readFileSync(f);
 const h={'content-type':ct,'cache-control':/^\/(img|_astro)\//.test(p)?'public, max-age=31536000, immutable':'public, max-age=0, must-revalidate'};
 if(/text|javascript|json|xml|svg/.test(ct)&&/gzip/.test(q.headers['accept-encoding']||'')){b=zlib.gzipSync(b);h['content-encoding']='gzip'}
 h['content-length']=b.length;r.writeHead(200,h);r.end(b)}).listen(+port,'127.0.0.1');
