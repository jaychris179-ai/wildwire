const feeds=['"Florida man" OR "bizarre arrest"','"bizarre incident" OR "unusual festival"','"odd news" OR "escaped animal"','"strange discovery" OR "rare species"'];
const direct=["https://www.nasa.gov/feed/","https://science.nasa.gov/feed/","https://www.jpl.nasa.gov/feeds/news/","https://www.smithsonianmag.com/rss/science-nature/","https://www.sciencedaily.com/rss/strange_offbeat.xml"];
export default {async fetch(request,env,ctx){
 const u=new URL(request.url);
 if(u.pathname==='/api/history'){
 if(request.method!=='GET')return new Response('Method not allowed',{status:405});
 const day=u.searchParams.get('day')||'';
 if(!/^(0[1-9]|1[0-2])\/(0[1-9]|[12][0-9]|3[01])$/.test(day))return new Response('Invalid date',{status:400});
 const key=new Request(u.origin+'/api/history?day='+encodeURIComponent(day));const hit=await caches.default.match(key);if(hit)return hit;
 for(const base of ['https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/events/','https://en.wikipedia.org/api/rest_v1/feed/onthisday/events/']){
 try{const r=await fetch(base+day,{signal:AbortSignal.timeout(8000),headers:{'User-Agent':'WILDWIRE/1.0 (https://wildwire.jaychris179.workers.dev/)','Accept':'application/json'}});if(!r.ok)continue;const j=await r.json();if(!Array.isArray(j.events))continue;const out=Response.json({events:j.events},{headers:{'Cache-Control':'public, max-age=86400'}});ctx.waitUntil(caches.default.put(key,out.clone()));return out;}catch{}
 }return new Response('Archive temporarily unavailable',{status:502});
 }
 if(u.pathname!=='/api/rss')return env.ASSETS.fetch(request);
 if(request.method!=='GET')return new Response('Method not allowed',{status:405});
 const id=u.searchParams.get('feed');
 if(!/^[0-8]$/.test(id||''))return new Response('Invalid feed',{status:400});
 const key=new Request(u.origin+'/api/rss?feed='+id);
 const cache=caches.default;const hit=await cache.match(key);if(hit)return hit;
 try{
 const upstream=new URL(Number(id)<4?'https://news.google.com/rss/search':direct[Number(id)-4]);
 if(Number(id)<4)upstream.search=new URLSearchParams({q:'('+feeds[Number(id)]+') when:14d',hl:'en-US',gl:'US',ceid:'US:en'});
 const r=await fetch(upstream,{signal:AbortSignal.timeout(10000),headers:{Accept:'application/rss+xml, application/xml'}});
 if(!r.ok)throw Error('Upstream '+r.status);
 const body=await r.text();if(!/<(?:rss|feed|rdf:RDF)[\s>]/i.test(body)||body.length>3000000)throw Error('Invalid RSS');
 const out=new Response(body,{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'public, max-age=600','X-Content-Type-Options':'nosniff'}});
 ctx.waitUntil(cache.put(key,out.clone()));return out;
 }catch{return new Response('RSS temporarily unavailable',{status:502,headers:{'Cache-Control':'no-store'}});}
}};
