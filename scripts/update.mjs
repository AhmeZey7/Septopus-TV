
// SeptOpus TV V2: public/free playlist builder. No video is downloaded or hosted.
const EPG = "https://doubo.tv/epg/doubo.xml.gz";
const AFRICA = new Set("DZ AO BJ BW BF BI CV CM CF TD KM CG CD DJ EG GQ ER SZ ET GA GM GH GN GW CI KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW".split(" "));
const countryFormatter = new Intl.DisplayNames(["fr"], {type:"region"});
const countryAliases = {UK:"GB",INT:"ZZ"};
const PANA = /^(?:Africanews|Africa\s?24|TV BRICS Africa|Nolly Africa|Canaf54|Vox Africa)/i;
// Domains of public broadcasters and known regional media providers, previously reviewed in V1.
const AFRICAN_DOMAINS = ["sen-gt.com","acangroup.org","sunnahmediagroupe.com","7info.net","albayane.ci","eglisemeiemali.org","beninwebtv.bj","daabaaru.bj","digitalchannel.bj","iconetv.bj","tvcbenin.com","edentv.bj","acnlive.net","lauradavemedia.com","it-innov.com","evi-tv.com","fortistv.com","galaxytvonline.com","newscentral.ng","ceflixcdn.com","royalmedia.co.ke","kamemetv.co.ke","pppfan.com","adesaplus.com","bokradio.co.za","freevisiontv.co.za","bbstv.ug","kbstv.co.ug","kingdommediaug.com","hydeinnovations.com","co-works.org","tv1.rw","tvm.co.mz","rtnb.bi","manasat.com","solmediaeg.com","playtv.com.ng","khuwemultimedia.com","vods2africa.com","castpin.com","broadlio.com","infomaniak.com","premiumfree.tv","ecotv.co.mz","mosaiquefm.net","tanitweb.net","mobtada.com","dreamtv.cm","btnrwanda.com","alwasattv.hibridcdn.net"];
const FREE_SPORTS = /^(?:Africa\s?24 Sport|AfroSport(?: Nigeria)?|CRTV Sports and Entertainment|Bahrain Sports [12]|Oman Sports TV|MNB Sport|L['’]Equipe|MGG TV|Real Madrid TV(?: English)?|ACI Sport TV|Mpira TV|FIFA\+|Sportitalia|World of Freesports|TVS (?:Bowling Network|Boxing|Classic Sports|Sports|Sports Bureau|Turbo|Women Sports)|Billiard TV|30A Golf Kingdom|ACL Cornhole TV|NHRA TV|FloHockey|FloRacing|Racer (?:Select|Network)|Swerve Combat|Unbeaten|beIN SPORTS XTRA(?: en Espa[nñ]ol)?(?:\s*(?:\(|$))|Red Bull TV|Trace Sport(?:s)? ?Stars|RMC After Foot|SuperTennis|RugbyPass|Tennis Channel 2|CBS Sports Golazo|NBC Sports NOW|ESPN8|Pac ?12 Insider|Eurovision Sport|NASCAR Channel|MotoAmerica TV|PFL MMA|GLORY Kickboxing|Journal du Golf TV|Willow Sports)/i;
const SPORT_DOMAINS = ["africa24.vedge.infomaniak.com","infomaniak.com","qna.org.qa","mgmlcdn.com","streamlock.net","akamaized.net","cloudfront.net","wurl.com","wurl.tv","amagi.tv","playouts.now.amagi.tv","frequency.stream","rmtv.akamaized.net","30a-tv.com","otteravision.com","multistream.it","rpn.bozztv.com","mnb.mn","r.eu.cdn-redge.media","nbcuni.com"];
const PAID = /(?:canal\s*\+|canalplus|beIN\s*Sports(?!\s*XTRA(?:\s+en\s+Espa[nñ]ol)?(?:\s*(?:\(|$)))|eurosport|sky\s*(?:sports?|cinema|racing)|premier\s*sports|supersport|dstv|sportdigital|tnt sports|rmc sport(?!\s*news)|fox sports|ESPN(?!8)|NHL Network|NBA (?:TV|AntenaPlay)|NHL AntenaPlay|MUTV|Inter TV|DAZN|hard knocks|NFL Network|NFL RedZone|MLB Network|TUDN|StarPlus|WWE Network|Big Ten Network|SEC Network|ACC Network|GolfPass|TyC Sports)/i;
const BROKEN_HOST = /(?:omxx\.net|iptv-24\.net|alwaysdata\.net|ranapkz|rezofoot|vavoo|smartplaytv\.in|tinyurl\.com|\/get\.php)/i;
const AUTH_QUERY = /[?&](?:jwt|token|access_token|auth|authorization|sig|signature|expires|expiry|key|password|username|sessionid|session_id|wmsauthsign|policy|hdnea|hdnts|x-amz-signature|x-amz-credential)=/i;
const BAD_CONTENT = /\b(?:adult|xxx|porn(?:o)?|18\+|nsfw)\b/i;
const GAMBLING = /\b(?:poker|betting|DraftKings|SportsGrid|ATG Live|TJK TV|Sky Racing)\b/i;
function attr(h,k){return h.match(new RegExp("\\b"+k+'="([^"]*)"',"i"))?.[1]||"";}
function country(x){let c=(x.code||x.id.match(/\.([a-z]{2})(?:@|$)/i)?.[1]||"ZZ").toUpperCase();return countryAliases[c]||(/^[A-Z]{2}$/.test(c)?c:"ZZ");}
function parse(s,source){
  if(typeof s!=="string"||!s.trimStart().startsWith("#EXTM3U")) throw new Error("Invalid playlist: "+source);
  const out=[];
  for(const block of s.split(/(?=^#EXTINF:)/gm).slice(1)){
    const lines=block.trim().split(/\r?\n/); const h=lines[0]; const url=lines.find(l=>/^https?:\/\//i.test(l));
    // Split at the first comma not inside a quoted attribute. Channel names may contain commas.
    let i=0, quoted=false;for(;i<h.length;i++){if(h[i]==='"')quoted=!quoted;else if(h[i]===","&&!quoted)break;}
    const id=attr(h,"tvg-id"),name=(h.slice(i+1).trim()||attr(h,"tvg-name")||id.split(".")[0]).trim();
    if(!url||!name||!id)continue;
    const x={id,name,url:url.trim(),logo:attr(h,"tvg-logo"),code:attr(h,"tvg-country"),category:attr(h,"group-title"),source};
    x.code=country(x);out.push(x);
  }
  return out;
}
function hostname(url){return url.match(/^https:\/\/([a-z0-9.-]+)(?::\d+)?(?:\/|$)/i)?.[1]?.toLowerCase()||""}
function domainAllowed(url,domains){const h=hostname(url);return domains.some(d=>h===d||h.endsWith("."+d))}
function cleanText(s){return (s||"").replace(/["\r\n]/g,"").trim();}
function normalizedName(s){return s.replace(/\s*\(\d+p\)/gi,"").replace(/\s*\[Not 24\/7\]/gi,"").toLowerCase().replace(/[^a-z0-9]/g,"");}
function admissible(x){
  const h=hostname(x.url);
  return /^https:\/\//i.test(x.url)&&h&&!/^\d+\.\d+\.\d+\.\d+$/.test(h)
    && /\.m3u8(?:$|[?#])/i.test(x.url)
    && !/\[(?:Geo-blocked|Offline)\]|Ⓖ/i.test(x.name)
    && !AUTH_QUERY.test(x.url)&&!BROKEN_HOST.test(x.url)&&!BAD_CONTENT.test(x.name+" "+x.category)
    && !PAID.test(x.name)&&!GAMBLING.test(x.name);
}
function isSports(x){return /(?:^|[;| ])sports?(?:$|[;| ])/i.test(x.category)||FREE_SPORTS.test(x.name)||/^SPORTS \|/.test(x.category);}
function sportGroup(x){
 const s=x.name;const g=[
 [/^beIN Sports XTRA/i,"beIN SPORTS XTRA (gratuit)"],[/^FIFA\+/i,"FIFA+"],[/^(Africa\s?24 Sport|Mpira TV|AfroSport|CRTV Sports)/i,"Afrique"],
 [/^(Bahrain Sports|Oman Sports|Dubai Sports|Abu Dhabi Sports|Alkass)/i,"Monde arabe"],[/^Red Bull/i,"Red Bull"],[/^TVS /i,"TVS"],
 [/^(Trace Sport)/i,"TRACE Sport Stars"],[/^(L['’]Equipe|RMC After Foot|Journal du Golf)/i,"France"],[/^Sport\s?Italia/i,"Sportitalia"],[/^MGG TV/i,"E-sport"],
 [/^(Real Madrid|talkSPORT|Football|Soccer|Futbol)/i,"Football"],[/^(Racer|Moto|NASCAR|Rally|NHRA|FloRacing|Monster Jam|TR Sport)/i,"Auto-moto"],
 [/^(Tennis|SuperTennis|Padel)/i,"Tennis et padel"],[/^(Combate|GLORY|PFL|UFC|Swerve|XFC|Boxing)/i,"Combats"],[/^(PGA|Golf|DP World Tour|30A Golf)/i,"Golf"],
 [/^Rugby/i,"Rugby"],[/^(Cricket|Willow)/i,"Cricket"],[/^(CBS Sports Golazo|NBC Sports NOW|ESPN8|TSN The Ocho|ACC|Pac ?12)/i,"Réseaux américains"],
 [/^Fuel TV/i,"FUEL TV"],[/^FloHockey/i,"Hockey"],[/^Billiard/i,"Billard"]];return "SPORTS | "+(g.find(([r])=>r.test(s))?.[1]||"Autres chaînes");
}
const SN_GROUPS = [
 ["Publiques et institutionnelles", /^(rts[12345]|chaineparlementaire|lcp)$/i],
 ["Généralistes", /^(2stv|7tvsenegal|africa7|aadatv|cnmtv|dakartvinternational|dunyatv|gtv|itv|rdvtv|rewmitv|sentv|ssmtv|sunulabeltv|tfm|walftv)$/i],
 ["Sports", /^(bantambatv|luttetv|dsports|totalmediasport)$/i],
 ["Religieuses", /^(a2ireligion|ahloumouridetv|ahlousunnahtv|alfaydatv|alkhadimiyyahtv|almouridiyyahtv|assamadiyyatv|asfiyahitv|bichritv|chabibatv|imtv|istikhama(tv)?|lampfalltv|layenetv|malikiatv|medinabayetv|mourchidtv|mouridetv|tawhidtv|tfmreligions|tivaouanetv|toubabeleltv|toubamondebitv|toubatv)$/i],
 ["Régionales et communautaires", /^(bambeytv|casamediatv|canalbanlieuetv|diamaguenetv|gmstv|grandyofftv|lougatv|mbourtv|ngorplustv|ouesttv|prestigethi(e|è)stv|saloumtv|sangalkamtv|tvssaloum|zigtv)$/i],
 ["Diaspora et langues nationales", /^(a2itv|a2inaija|afrikapoulaartv|diaspora24|pulaagu|radiotelefulbe)$/i],
 ["Éducation et jeunesse", /^(canaleducation|drtstv|senjeunestv|teleecole|teleucb)$/i],
 ["Culture, musique et divertissement", /^(a2imusic|amanitv|2sracines|fashionafricatv|galsen24tv|gelongalchannel|keurndananetv|rtjtv|sunuyeuf|telemusiksenegal|tmtv|urbanafricatv|wassatv|yakaartv)$/i],
 ["Web TV et information", /^(2atv|313digital|dakaractutv|ecomediatv|leraltv|lobstv|mediainfostv|onenationtv|publicsntv|rtmdtv|senewebtv|siweultv|sunugal24|telesenegaltv|terangasenegaltv|wanneltv|wf1tv|xalaattv)$/i],
];
function senegalGroup(x){
 const id=(x.id.split(".")[0]||"").replace(/[^a-z0-9]/gi,"");
 const category=SN_GROUPS.find(([,r])=>r.test(id))?.[0]||
   (isSports(x)?"Sports":/religious|religion/i.test(x.category)?"Religieuses":/music|culture|entertainment/i.test(x.category)?"Culture, musique et divertissement":/education|kids/i.test(x.category)?"Éducation et jeunesse":/news|business/i.test(x.category)?"Web TV et information":"Autres chaînes");
 return "Sénégal | "+category;
}
function groupRank(g){
 if(g.startsWith("Sénégal | ")){
   const category=g.split(" | ")[1]; const i=SN_GROUPS.findIndex(([n])=>n===category);
   return "00"+String(i<0?99:i).padStart(2,"0")+g;
 }
 return g.startsWith("SPORTS")?"01"+g:g.startsWith("Afrique")?"02"+g:"03"+g;
}
function grouping(x){
 if(x.code==="SN")return senegalGroup(x);if(isSports(x))return sportGroup(x);if(PANA.test(x.name))return "Afrique | Panafricaines";
 const c=x.code==="ZZ"?"International":countryFormatter.of(x.code);
 return AFRICA.has(x.code)?"Afrique | "+c:c;
}

const AFRICAN_CHANNEL_HOSTS = [
 [/^(?:ORTB TV|Benin TV Junior|Blacsktream tv|Miracle TV\+)/i,["streamakaci.tv"]],
 [/^(?:Medi ?1 TV|AL24 News)/i,["cdn.live.easybroadcast.io"]],
 [/^2M Monde/i,["r.eu.cdn-redge.media"]],
 [/^Le Nouveau Manager TV/i,["lnmlive.com"]],
 [/^TV Cidade/i,["stmv1.srvif.com"]],
 [/^Akili Kids!/i,["m6.livecdn.io"]],
 [/^(?:MERU TV|Capuchin TV)/i,["goliveafrica.media"]],
 [/^LN24SA/i,["cdnstack.internetmultimediaonline.org"]],
 [/^Faith Africa/i,["faithnow-hls.secdn.net"]],
 [/^Hope Channel Africa/i,["jstre.am"]],
 [/^Don de Dieu TV/i,["live.aloreisdigilab.com"]],
 [/^Mahaasin TV/i,["mahaasintv.livebox.co.in"]],
 [/^Jubbaland TV/i,["cdn.mediavisionuk.com"]]
];
const EXTRA_SPORT_HOSTS = [
 [/^TVR Sport/i,["tvr-sport.lg.mncdn.com"]],
 [/^Esport3/i,["3catdirectes.cat"]],
 [/^A Spor\b/i,["turknet.ercdn.net"]],
 [/^Al Iraqia Sport/i,["imn-live.esite-lab.com"]],
 [/^HTSpor TV/i,["ciner.daioncdn.net"]],
 [/^DD Sports HD/i,["cdn.pishow.tv"]],
 [/^Canal Showsport/i,["livestream.lumpentv.com.ar"]],
 [/^CDN Deportes/i,["canalesdominicanos.live"]],
 [/^Lazio Style Channel/i,["sportitalialive.it"]],
 [/^MRTV Sports/i,["mrtvott.com"]],
 [/^ORF Sport\+/i,["ors.at"]],
 [/^Persiana Fight/i,["persiana.live"]],
 [/^Realitatea Sportiva/i,["realitatea.net"]],
 [/^Türkmenistan Sport/i,["tv.online.tm"]],
 [/^Slopes TV/i,["getpublica.com"]],
 [/^Sport Total FM/i,["livesptfm.com"]],
 [/^More Than Sports TV/i,["iptv-playoutcenter.de"]],
 [/^FITE 24\/7/i,["cloudfront.net"]],
 [/^Fuel TV/i,["amagi.tv"]],
 [/^HBCU-GO Sports/i,["klowdtv.com"]],
 [/^FTF Sports/i,["cdn77.org"]],
 [/^Lacrosse TV/i,["klowdtv.com"]],
 [/^Strongman Champions League/i,["wurl.tv"]],
 [/^Trace Sport Stars/i,["channels.trace.plus"]],
 [/^Stadium/i,["global.transmit.live"]],
 [/^MMA TV\.com/i,["streams2.sofast.tv"]],
 [/^XFC TV/i,["getpublica.com"]],
 [/^ITV Deportes/i,["otteravision.com"]],
 [/^Vinx TV/i,["live.enfoque.media"]]
];
function matchedOrigin(x,pairs){return pairs.some(([r,domains])=>r.test(x.name)&&domainAllowed(x.url,domains));}

function select({doubo,free,adeel,nexonic,seed,senegal=[]}){
 const d=parse(doubo,"Doubo"),a=parse(adeel,"Adeel"),n=parse(nexonic,"Nexonic"),f=parse(free,"Free-TV"),v=parse(seed,"Sélection V1");
 // Stop on upstream failure/truncation instead of replacing a healthy playlist.
 if(d.length<2500||a.length<5000||n.length<2000||f.length<1000)throw new Error("Incomplete upstream catalogue; existing playlist retained");
 const freetvURLs=new Set(f.filter(x=>!/\[(?:Geo-blocked|Offline)\]|Ⓖ/i.test(x.name)).map(x=>x.url));
 const reviewed=new Map(v.filter(admissible).map(x=>[x.url,x]));
 const candidates=[...senegal];
 for(const x of d)if(x.code!=="SN"&&admissible(x))candidates.push(x);
 for(const x0 of [...a,...n]){
    const x={...x0};if(x.code==="SN"||!admissible(x))continue;
    const previous=reviewed.get(x.url);
    // Supplemental links: already reviewed V1, independently listed by Free-TV and currently validated,
    // or direct regional broadcasters / recognized free sports feeds on approved providers.
    const africa=AFRICA.has(x.code)&&(domainAllowed(x.url,AFRICAN_DOMAINS)||matchedOrigin(x,AFRICAN_CHANNEL_HOSTS));
    const freeSport=(FREE_SPORTS.test(x.name)&&domainAllowed(x.url,SPORT_DOMAINS))||matchedOrigin(x,EXTRA_SPORT_HOSTS);
    if(!(previous||freetvURLs.has(x.url)||africa||freeSport))continue;
    if(previous&&isSports(previous))x.category=previous.category;
    if(freeSport)x.category="Sports";
    if(x.source==="Nexonic"&&previous)x.code=previous.code;
    candidates.push(x);
 }
 const urls=new Set(),ids=new Set(),names=new Set(),result=[];
 for(const x of candidates){
   const group=grouping(x);
   const title=normalizedName(x.name);
   const id=x.id.toLowerCase();
   const key=group+"|"+title;
   if(urls.has(x.url)||ids.has(id)||names.has(key))continue;
   urls.add(x.url);ids.add(id);names.add(key);result.push({...x,group});
 }
 result.sort((a,b)=>groupRank(a.group).localeCompare(groupRank(b.group),"fr")||a.name.localeCompare(b.name,"fr")||a.id.localeCompare(b.id));
 if(result.length<1000)throw new Error("Unsafe result size; existing playlist retained");
 return result;
}
function render(result){
 const header='#EXTM3U x-tvg-url="'+EPG+'" url-tvg="'+EPG+'"\n'
  +'# SeptOpus TV V2 | Gratuit, sources publiques | EPG XMLTV Doubo\n'
  +'# Attribution: Doubo Public Channel Directory (CC BY 4.0) https://github.com/streamline-iptv/iptv-playlists\n'
  +'# Sources complémentaires: https://github.com/Free-TV/IPTV ; https://github.com/AdeelWajid/iptv_validated_list ; https://github.com/nexonic-technologies/nexonic-iptv\n'
  +'# Sénégal : sources publiques IPTV-org et sources directes des diffuseurs (manifestes HLS contrôlés).\n'
  +'# Sélection et classement adaptés; les droits des programmes appartiennent aux diffuseurs.\n'
  +'# Disponibilité au Sénégal non testée localement; aucun contournement géographique.\n';
 return header+result.map(x=>'#EXTINF:-1 tvg-id="'+cleanText(x.id)+'" tvg-logo="'+cleanText(x.logo)+'" tvg-country="'+cleanText(x.code)+'" group-title="'+cleanText(x.group)+'",'+cleanText(x.name)+'\n'+x.url+'\n').join("");
}
function summarize(result){
 const bySource={},groups={};for(const x of result){bySource[x.source]=(bySource[x.source]||0)+1;groups[x.group]=(groups[x.group]||0)+1;}
 return {channels:result.length,sports:result.filter(x=>x.group.startsWith("SPORTS |")).length,africa:result.filter(x=>AFRICA.has(x.code)).length,africanCountries:new Set(result.filter(x=>AFRICA.has(x.code)).map(x=>x.code)).size,senegal:result.filter(x=>x.code==="SN").length,senegalGroups:Object.fromEntries(Object.entries(groups).filter(([key])=>key.startsWith("Sénégal | "))),groups:Object.keys(groups).length,sportGroups:Object.keys(groups).filter(x=>x.startsWith("SPORTS |")).length,countries:new Set(result.map(x=>x.code)).size,bySource};
}


// Dedicated Senegalese inventory. No segment or programme is fetched; only HLS
// manifests on the public broadcaster/CDN sources are checked. Unlisted providers
// require review before they can be used by the automatic refresh.
const SN_ORIGINS=["sen-gt.com","acangroup.org","sunnahmediagroupe.com","imediasn.com","endour.net","goccn.cloud","streamlock.net","streamakaci.tv","d24tv.com","play.video.primcast.com","rezopro.playerlive.nl"];
function snCandidate(x){
 return x.code==="SN"&&admissible(x)&&!x.url.includes("?")&&domainAllowed(x.url,SN_ORIGINS);
}
async function readManifest(url){
 const res=await fetch(url,{signal:AbortSignal.timeout(15000),headers:{"User-Agent":"SeptOpusTV playlist check (HLS metadata only)","Accept":"application/vnd.apple.mpegurl, application/x-mpegURL, */*"}});
 if(!res.ok)throw new Error("HTTP "+res.status);
 if(!res.url.startsWith("https://"))throw new Error("insecure redirect");
 const length=Number(res.headers.get("content-length")||0);
 if(length>262144)throw new Error("manifest too large");
 const reader=res.body.getReader(), decoder=new TextDecoder();
 let bytes=0,body="";
 try{while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.length;if(bytes>262144)throw new Error("manifest too large");body+=decoder.decode(value,{stream:true});}body+=decoder.decode();}
 finally{await reader.cancel().catch(()=>{});}
 if(!body.trimStart().startsWith("#EXTM3U"))throw new Error("not HLS");
 return {body,url:res.url};
}
function isLiveManifest(body){
 return /#EXT-X-TARGETDURATION:/.test(body)&&/#EXTINF:/.test(body)&&!/#EXT-X-ENDLIST/.test(body)&&!/#EXT-X-KEY:.*METHOD=(?!NONE(?:,|$))/m.test(body);
}
async function testSenegal(x){
 for(let pass=0;pass<2;pass++)try{
   let {body,url}=await readManifest(x.url);
   for(let attempt=0;attempt<2&&body.includes("#EXT-X-STREAM-INF");attempt++){
     const variant=body.match(/#EXT-X-STREAM-INF[^\r\n]*\r?\n([^#\s][^\r\n]*)/);
     if(!variant)throw new Error("no HLS variant");
     const next=new URL(variant[1].trim(),url);
     if(next.protocol!=="https:")throw new Error("insecure variant");
     ({body,url}=await readManifest(next.href));
   }
   return isLiveManifest(body);
 }catch(e){if(pass===1||/HTTP (401|403|451)/.test(e.message)){console.log("SN non confirmé: "+x.name+" ("+e.message+")");return false;}}
 return false;
}
async function verifiedSenegal(direct,upstream,metadata){
 const known=parse(direct,"Diffuseurs SN"),listed=parse(upstream,"IPTV-org SN");
 const logos=new Map(metadata.filter(x=>x.logo).map(x=>[x.id.split("@")[0].toLowerCase(),x.logo]));
 const seen=new Set(),candidates=[];
 for(const x of [...known,...listed]){
   if(!snCandidate(x)||seen.has(x.url))continue;
   seen.add(x.url);
   if(!x.logo)x.logo=logos.get(x.id.split("@")[0].toLowerCase())||"";
   candidates.push(x);
 }
 const checks=await Promise.all(candidates.map(async x=>[x,await testSenegal(x)]));
 const valid=[],ids=new Set();
 for(const [x,ok] of checks){
   const key=x.id.split("@")[0].toLowerCase();
   if(ok&&!ids.has(key)){ids.add(key);valid.push(x);}
 }
 if(!valid.length)throw new Error("No Senegalese public HLS manifest verified; previous edition retained");
 console.log("SN: "+valid.length+" verified manifests / "+candidates.length+" candidates");
 return valid;
}

import {readFile,writeFile,rename} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
const ROOT=resolve(fileURLToPath(new URL(".",import.meta.url)),"..");
const SOURCE_URLS={
  doubo:"https://raw.githubusercontent.com/streamline-iptv/iptv-playlists/dist/index.m3u",
  free:"https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8",
  adeel:"https://raw.githubusercontent.com/AdeelWajid/iptv_validated_list/main/playlist.m3u",
  nexonic:"https://raw.githubusercontent.com/nexonic-technologies/nexonic-iptv/main/playlists/verified.m3u",
  sn:"https://raw.githubusercontent.com/iptv-org/iptv/master/streams/sn.m3u"
};
async function download(url){
  const res=await fetch(url,{signal:AbortSignal.timeout(60000),headers:{"User-Agent":"SeptOpusTV public playlist builder"}});
  if(!res.ok)throw new Error("Upstream HTTP "+res.status+": "+url);
  const length=Number(res.headers.get("content-length")||0);
  if(length>20000000)throw new Error("Upstream file too large: "+url);
  const data=await res.text();
  if(data.length>20000000||!data.trimStart().startsWith("#EXTM3U"))throw new Error("Invalid upstream: "+url);
  return data;
}
async function atomicWrite(path,contents){const temp=path+".tmp";await writeFile(temp,contents,"utf8");await rename(temp,path);}
async function main(){
  const sourcePairs=await Promise.all(Object.entries(SOURCE_URLS).map(async ([name,url])=>[name,await download(url)]));
  const seed=await readFile(resolve(ROOT,"sources/selection-v1.m3u"),"utf8");
  const sources=Object.fromEntries(sourcePairs);
  const direct=await readFile(resolve(ROOT,"sources/senegal-public.m3u"),"utf8");
  const metadata=[...parse(sources.doubo,"Doubo"),...parse(sources.adeel,"Adeel"),...parse(sources.nexonic,"Nexonic"),...parse(seed,"Sélection V1")];
  const senegal=await verifiedSenegal(direct,sources.sn,metadata);
  const result=select({...sources,seed,senegal});
  const output=render(result);
  // Prevent large catalogue drops; retain the last successful edition when a provider is unstable.
  let old="";try{old=await readFile(resolve(ROOT,"SeptOpus_TV.m3u"),"utf8")}catch(e){if(e.code!=="ENOENT")throw e;}
  const oldCount=(old.match(/^#EXTINF:/gm)||[]).length;
  const oldSN=old?(old.match(/^#EXTINF:.*tvg-country="SN"/gm)||[]).length:0;
  if(oldSN&&senegal.length<Math.ceil(oldSN/2))throw new Error("Senegal catalogue dropped by more than half; prior edition retained");
  if(oldCount&&result.length<oldCount*0.75)throw new Error("Catalogue dropped by more than 25%; existing edition retained");
  if((output.match(/^#EXTINF:/gm)||[]).length!==result.length||new Set(result.map(x=>x.url)).size!==result.length)throw new Error("Output validation failed");
  const stats=summarize(result);
  await atomicWrite(resolve(ROOT,"SeptOpus_TV.m3u"),output);
  await atomicWrite(resolve(ROOT,"stats.json"),JSON.stringify(stats,null,2)+"\n");
  console.log(JSON.stringify(stats,null,2));
}
if(process.argv.includes("--self-test")){
  const sample='#EXTM3U\n#EXTINF:-1 tvg-id="Demo.sn@SD" group-title="General",Demo, Télé\nhttps://example.org/demo.m3u8\n';
  const [x]=parse(sample,"test");
  if(x.name!=="Demo, Télé"||x.code!=="SN"||!admissible(x)||grouping(x)!=="Sénégal | Autres chaînes")throw new Error("Parser test failed");
  if(admissible({...x,url:"https://example.org/demo.m3u8?jwt=secret"})||admissible({...x,name:"beIN Sports 1"})||admissible({...x,name:"Demo [Geo-blocked]"}))throw new Error("Safety filter test failed");
  if(grouping({...x,code:"FR",name:"FIFA+ French",category:"Sports"})!=="SPORTS | FIFA+")throw new Error("Sports grouping test failed");
  if(grouping({...x,id:"BantambaTV.sn@SD",code:"SN",category:"Sports"})!=="Sénégal | Sports"||grouping({...x,id:"AhlouSunnahTV.sn@SD"})!=="Sénégal | Religieuses"||grouping({...x,id:"LougaTV.sn@SD"})!=="Sénégal | Régionales et communautaires")throw new Error("Senegal grouping failed");
  if(!snCandidate({...x,url:"https://stream.sen-gt.com/test.m3u8"})||snCandidate({...x,url:"https://stream.sen-gt.com/test.m3u8?wmsAuthSign=xyz"}))throw new Error("Senegal domain filter failed");
  if(!isLiveManifest("#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXTINF:6,\na.ts\n")||isLiveManifest("#EXTM3U\n#EXT-X-TARGETDURATION:6\n#EXTINF:6,\na.ts\n#EXT-X-ENDLIST"))throw new Error("HLS check failed");
  console.log("Self-tests passed");
}else await main();

