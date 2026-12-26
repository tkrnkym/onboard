const paths = new Set(['summary', 'vaults', 'notion', 'costs', 'peers'])
const mime = {woff:'font/woff',woff2:'font/woff2',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',html:'text/html; charset=utf-8'}
const headers = {
  'Cache-Control':'private, no-store',
  'Referrer-Policy':'no-referrer',
  'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY',
  'X-Robots-Tag':'noindex, nofollow',
  'Cross-Origin-Resource-Policy':'same-origin',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
}
function response(status,body='',type='text/plain; charset=utf-8'){
  return new Response(body,{status,headers:{...headers,'Content-Type':type}})
}
const locked='<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Onboard · 非公開</title><style>body{margin:0;background:#f5f5f7;color:#1d1d1f;font:16px system-ui;display:grid;place-items:center;min-height:100svh}main{padding:40px;background:white;border-radius:24px;width:min(420px,70vw)}b{color:#c8302f;letter-spacing:.16em}h1{font-size:24px}p{line-height:1.8;color:#555}</style><main><b>ONBOARD</b><h1>本人認証が必要です</h1><p>Cloudflare Access で認証されたアカウントのみ閲覧できます。</p></main></html>'
export default {
  async fetch(request,env,ctx){
    const url=new URL(request.url)
    if(url.hostname!=='onboard.tkrnkym.workers.dev'||url.protocol!=='https:')return response(403)
    if(!['GET','HEAD'].includes(request.method))return response(405)
    const path=url.pathname==='/'?'/index.html':url.pathname
    const deny=()=>path==='/index.html'?response(403,locked,mime.html):response(403)
    try{
      // Only use Cloudflare's authenticated execution context, never caller-provided identity headers.
      if(!ctx?.access||!env.OWNER_EMAIL)return deny()
      const identity=await ctx.access.getIdentity()
      if(!identity?.email||identity.email.toLowerCase()!==env.OWNER_EMAIL.trim().toLowerCase())return deny()
      // Only authenticated owner activity can request a refresh. Store no identity or client address.
      if(path==='/index.html'||path==='/api/summary'){
        ctx.waitUntil?.((async()=>{
          const now=Date.now()
          const last=Number(await env.PRIVATE.get('presence'))
          if(!last||now-last>180000)await env.PRIVATE.put('presence',String(now),{expirationTtl:600})
        })().catch(()=>{}))
      }
      if(path.startsWith('/api/')){
        const name=path.slice(5)
        if(!paths.has(name))return response(404)
        if(request.headers.get('sec-fetch-site')!=='same-origin')return deny()
        // During the staged rollout, old publishers still write individual keys.
        const dashboard=await env.PRIVATE.get('dashboard','json')
        const snapshot=dashboard==null
          ? await env.PRIVATE.get('live:'+name,'json')
          : dashboard.schema===1 ? dashboard.parts?.[name] : null
        const age=Date.now()-snapshot?.at
        if(!Number.isFinite(snapshot?.at)||!Number.isFinite(age)||age< -30000||age>360000||!snapshot?.data)return response(503,'{"error":"unavailable"}','application/json')
        return response(200,JSON.stringify(snapshot.data),'application/json')
      }
      if(path!=='/index.html'&&!/^\/assets\/[a-zA-Z0-9_.-]+\.(js|css|woff2?)$/.test(path))return response(404)
      const body=await env.PRIVATE.get('ui:'+path,'arrayBuffer')
      return body?response(200,body,mime[path.split('.').pop()]):response(503,'画面を準備しています。')
    } catch { return response(503) }
  }
}
