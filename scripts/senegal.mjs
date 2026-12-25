// Public HLS metadata only. Never fetch audio/video segments, keys, cookies or signed feed URLs.
const delay = ms => new Promise(r => setTimeout(r, ms));
const auth = /[?&](?:jwt|token|access_token|auth|authorization|sig|signature|expires|expiry|key|password|username|sessionid|session_id|wmsauthsign|policy|hdnea|hdnts|x-amz-signature|x-amz-credential)=/i;
const hostMatches = (host, hosts) => hosts.some(h => host === h || host.endsWith('.' + h));
function safeURL(raw, hosts, allowQuery = false) {
  const u = new URL(raw);
  if (u.protocol !== 'https:' || u.username || u.password || u.hash ||
      !hostMatches(u.hostname, hosts) || (!allowQuery && u.search) || auth.test(u.search))
    throw new Error('URL hors périmètre ou avec authentification');
  return u;
}
async function readText(raw, hosts, {max=262144, query=false, fetcher=fetch, postChannel=null}={}) {
  let u=safeURL(raw,hosts,query);
  // This exact endpoint is the public, read-only player request declared by iGFM's
  // watch() JavaScript. Never accept arbitrary POST destinations, cookies or credentials.
  if(postChannel!==null&&(u.href!=='https://www.igfm.sn/fetchers/fetch_live.php'||!['tfm','lobstv'].includes(postChannel)))
    throw new Error('Requête lecteur hors périmètre');
  const post=postChannel===null?{}:{method:'POST',body:new URLSearchParams({channel:postChannel}).toString()};
  const extraHeaders=postChannel===null?{}:{'X-Requested-With':'XMLHttpRequest','Content-Type':'application/x-www-form-urlencoded','Referer':'https://www.igfm.sn/'+postChannel+'-live'};
  for(let redirects=0; redirects<4; redirects++){
    const r=await fetcher(u.href,{...post,redirect:'manual',signal:AbortSignal.timeout(15000),
      headers:{'Accept':'*/*','User-Agent':'SeptOpusTV public metadata monitor','Cache-Control':'no-cache',...extraHeaders}});
    if([301,302,303,307,308].includes(r.status)){
      const next=r.headers.get('location');await r.body?.cancel().catch(()=>{});
      if(postChannel!==null)throw new Error('Redirection du lecteur POST non suivie');
      if(!next)throw new Error('Redirection sans destination');
      u=safeURL(new URL(next,u).href,hosts,query);continue;
    }
    if(!r.ok){await r.body?.cancel().catch(()=>{});throw new Error('HTTP '+r.status);}
    const length=Number(r.headers.get('content-length')||0);
    if(length>max){await r.body?.cancel().catch(()=>{});throw new Error('Métadonnées trop volumineuses');}
    const reader=r.body.getReader(), decoder=new TextDecoder();
    let body='',bytes=0;
    try{while(true){const {value,done}=await reader.read();if(done)break;
      bytes+=value.length;if(bytes>max)throw new Error('Métadonnées trop volumineuses');
      body+=decoder.decode(value,{stream:true});}body+=decoder.decode();}
    finally{await reader.cancel().catch(()=>{});}
    return {body,url:u.href};
  }
  throw new Error('Trop de redirections');
}
export function mediaInfo(body) {
  if(!body.trimStart().startsWith('#EXTM3U')||
     !/#EXT-X-TARGETDURATION:/m.test(body)||!/^#EXTINF:/m.test(body)||
     /#EXT-X-ENDLIST|#EXT-X-PLAYLIST-TYPE:VOD|#EXT-X-(?:SESSION-)?KEY:.*METHOD=(?!NONE(?:,|$))/m.test(body))
    throw new Error('HLS non direct, chiffré ou invalide');
  const lines=body.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'));
  if(!lines.length)throw new Error('Aucune référence média');
  const seq=body.match(/^#EXT-X-MEDIA-SEQUENCE:(\d+)/m)?.[1];
  return {seq:seq===undefined?null:Number(seq),last:lines.at(-1),target:Number(body.match(/#EXT-X-TARGETDURATION:(\d+)/)?.[1]||6)};
}
export function advances(a,b){return a.seq!==null&&b.seq!==null?b.seq>a.seq:a.last!==b.last;}
async function resolveMedia(url,hosts,fetcher){
  let current=await readText(url,hosts,{fetcher}),resolution=null;
  for(let i=0;i<3;i++){
    if(!current.body.trimStart().startsWith('#EXTM3U'))throw new Error('Réponse non HLS');
    if(/#EXT-X-(?:SESSION-)?KEY:.*METHOD=(?!NONE(?:,|$))/m.test(current.body))throw new Error('HLS chiffré');
    if(!current.body.includes('#EXT-X-STREAM-INF'))return {...current,resolution,info:mediaInfo(current.body)};
    const pairs=[...current.body.matchAll(/^#EXT-X-STREAM-INF:([^\r\n]*)\r?\n([^#\s][^\r\n]*)/gm)].map(m=>({url:m[2].trim(),width:Number(m[1].match(/RESOLUTION=(\d+)x/)?.[1]||0),resolution:m[1].match(/RESOLUTION=(\d+x\d+)/)?.[1]||null}));
    if(!pairs.length)throw new Error('Variante HLS absente');
    // Use the exact variant emitted by the public master; no URL mutation or auth bypass.
    // The normal context parameter (e.g. hls_ctx) is allowed; access credentials are rejected.
    let lastError;
    for(const p of pairs.sort((a,b)=>b.width-a.width)){
      try{const u=safeURL(new URL(p.url,current.url).href,hosts,true);current=await readText(u.href,hosts,{query:true,fetcher});resolution=p.resolution||resolution;lastError=null;break;}
      catch(e){lastError=e;}
    }
    if(lastError)throw lastError;
  }
  throw new Error('Manifestes imbriqués trop profonds');
}
export async function probe(url,hosts,{fetcher=fetch,sleep=delay}={}){
  const checkedAt=new Date().toISOString();
  const attempts=[];
  for(let n=0;n<2;n++){
    try{
      const a=await resolveMedia(url,hosts,fetcher);
      // Re-read the media playlist after at least one target duration, with a bounded wait.
      await sleep(Math.min(35000,Math.max(8000,(a.info.target+3)*1000)));
      const b=await readText(a.url,hosts,{query:true,fetcher});
      const info=mediaInfo(b.body);
      if(!advances(a.info,info))throw new Error('Séquence HLS stationnaire');
      attempts.push({result:'progression',sequenceBefore:a.info.seq,sequenceAfter:info.seq});
      return {ok:true,checkedAt,resolution:a.resolution,attempts};
    }catch(e){
      const message=String(e.message).split('?')[0].slice(0,150);
      attempts.push({result:message});
      if(/HTTP (401|403|451)|chiffré|authentification|hors périmètre/i.test(message))return {ok:false,restricted:true,checkedAt,attempts};
      if(n===0)await sleep(2500);
    }
  }
  return {ok:false,restricted:false,checkedAt,attempts};
}
export async function discover(row){
  const out=[],findings=[];
  for(const d of row.discovery||[]){
    try{
      // Only explicitly reviewed public pages/API resources; never extract or persist signed URLs.
      if(d.kind==='dailymotion-metadata'){
        // Official, documented public metadata fields; no player token, media or ingest request.
        const u=new URL(d.url);
        if(u.origin!=='https://api.dailymotion.com'||!/^\/video\/x[a-z0-9]+$/i.test(u.pathname)||u.search)
          throw new Error('API vidéo hors périmètre');
        u.searchParams.set('fields','id,title,mode,onair,status,published,live_airing_time');
        const {body}=await readText(u.href,[u.hostname],{query:true,max:100000});
        const j=JSON.parse(body);
        findings.push({source:d.url,checkedAt:new Date().toISOString(),result:'HTTP 200',platform:'Dailymotion',mode:j.mode||null,onAir:j.onair===true,publication:j.status||null,temporaryReferences:0,unreviewedReferences:0,approvedCandidates:0});
        continue;
      }
      const {body}=await readText(d.url,[new URL(d.url).hostname],{max:2000000,postChannel:d.kind==='igfm-player'?d.channel:null});
      const text=body.replace(/\\\//g,'/').replace(/&amp;/g,'&');
      const raw=[...new Set(text.match(/https:\/\/[^\s"'<>\\]+?\.m3u8(?:\?[^\s"'<>\\]*)?/gi)||[])];
      // Walf's official embedded player contains a character-array URL with a
      // wmsAuthSign parameter. Count only its marker; do not decode or retain the URL.
      const signedMarker=/"w"\s*,\s*"m"\s*,\s*"s"\s*,\s*"A"\s*,\s*"u"\s*,\s*"t"\s*,\s*"h"\s*,\s*"S"\s*,\s*"i"\s*,\s*"g"\s*,\s*"n"/i;
      let signed=signedMarker.test(text)?1:0,review=0;
      const platformReferences=[...new Set((text.match(/https:\/\/(?:geo\.dailymotion\.com|www\.youtube(?:-nocookie)?\.com)\/(?:embed|player)\/[^\s"'<>\\]+/gi)||[]).map(x=>x.split('?')[0]))].length;
      for(const v of raw){
        if(v.includes('?')){signed++;continue;}
        if(d.metadataOnly||!d.allowedHosts?.length){review++;continue;}
        try{
          const u=safeURL(v,d.allowedHosts);
          if(!d.pathPattern||!new RegExp(d.pathPattern).test(u.pathname)){review++;continue;}
          out.push({url:u.href,source:d.url});
        }catch{review++;}
      }
      findings.push({source:d.url,checkedAt:new Date().toISOString(),result:'HTTP 200',temporaryReferences:signed,unreviewedReferences:review,platformReferences,approvedCandidates:out.filter(x=>x.source===d.url).length});
    }catch(e){findings.push({source:d.url,checkedAt:new Date().toISOString(),result:String(e.message).split('?')[0].slice(0,150)});}
  }
  return {candidates:out,findings};
}
export async function selfTest(){
  const a=mediaInfo('#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXT-X-MEDIA-SEQUENCE:10\n#EXTINF:5,\na.ts\n');
  const b={...a,seq:11};if(!advances(a,b)||advances(b,a))throw new Error('Progression test failed');
  for(const suffix of ['#EXT-X-ENDLIST','#EXT-X-KEY:METHOD=AES-128,URI="key"']){
    let rejected=false;try{mediaInfo('#EXTM3U\n#EXT-X-TARGETDURATION:5\n#EXTINF:5,\na.ts\n'+suffix);}catch{rejected=true;}
    if(!rejected)throw new Error('Invalid HLS accepted');
  }
  let rejected=false;try{safeURL('https://test.example/index.m3u8?token=x',['test.example'],true);}catch{rejected=true;}
  if(!rejected)throw new Error('Signed URL accepted');
  console.log('Senegal metadata tests passed');
}
