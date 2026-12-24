const feeds=['"Florida man" OR "bizarre arrest"','"bizarre incident" OR "unusual festival"','"odd news" OR "escaped animal"','"strange discovery" OR "rare species"'];
export default {async fetch(request,env,ctx){
 const u=new URL(request.url);
 if(u.pathname!=='/api/rss')return env.ASSETS.fetch(request);
 if(request.method!=='GET')return new Response('Method not allowed',{status:405});
 const id=u.searchParams.get('feed');
 if(!/^[0-3]$/.test(id||''))return new Response('Invalid feed',{status:400});
 const key=new Request(u.origin+'/api/rss?feed='+id);
 const cache=caches.default;const hit=await cache.match(key);if(hit)return hit;
 try{
 const upstream=new URL('https://news.google.com/rss/search');
 upstream.search=new URLSearchParams({q:'('+feeds[Number(id)]+') when:14d',hl:'en-US',gl:'US',ceid:'US:en'});
 const r=await fetch(upstream,{signal:AbortSignal.timeout(10000),headers:{Accept:'application/rss+xml, application/xml'}});
 if(!r.ok)throw Error('Upstream '+r.status);
 const body=await r.text();if(!/<rss[\s>]/i.test(body)||body.length>3000000)throw Error('Invalid RSS');
 const out=new Response(body,{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'public, max-age=600','X-Content-Type-Options':'nosniff'}});
 ctx.waitUntil(cache.put(key,out.clone()));return out;
 }catch{return new Response('RSS temporarily unavailable',{status:502,headers:{'Cache-Control':'no-store'}});}
}};
