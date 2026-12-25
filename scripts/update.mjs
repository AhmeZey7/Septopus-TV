
// SeptOpus TV V2: public/free playlist builder. No video is downloaded or hosted.
import {probe, discover, selfTest as senegalSelfTest} from "./senegal.mjs";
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
 ["Chaînes publiques", /^(rts[12345]|chaineparlementaire|lcp)$/i],
 ["Généralistes", /^(2stv|7tvsenegal|africa7|aadatv|cnmtv|dakartvinternational|gtv|itv|rdvtv|rewmitv|sentv|ssmtv|tfm|walftv)$/i],
 ["Information", /^(leraltv|lobstv|sunulabeltv|dakaractutv|senewebtv|mediainfostv)$/i],
 ["Sports", /^(bantambatv|luttetv|dsports|totalmediasport)$/i],
 ["Culture et divertissement", /^(a2imusic|amanitv|2sracines|dunyatv|fashionafricatv|galsen24tv|gelongalchannel|keurndananetv|rtjtv|sunuyeuf|telemusiksenegal|tmtv|urbanafricatv|wassatv|yakaartv)$/i],
 ["Religieuses", /^(a2ireligion|ahloumouridetv|ahlousunnahtv|alfaydatv|alkhadimiyyahtv|almouridiyyahtv|assamadiyyatv|asfiyahitv|bichritv|chabibatv|imtv|istikhama(tv)?|lampfalltv|layenetv|malikiatv|medinabayetv|mourchidtv|mouridetv|tawhidtv|tfmreligions|tivaouanetv|toubabeleltv|toubamondebitv|toubatv)$/i],
 ["Régionales et communautaires", /^(bambeytv|casamediatv|canalbanlieuetv|diamaguenetv|gmstv|grandyofftv|lougatv|mbourtv|ngorplustv|ouesttv|prestigethi(e|è)stv|saloumtv|sangalkamtv|tvssaloum|zigtv)$/i],
 ["Langues nationales", /^(afrikapoulaartv|pulaagu|radiotelefulbe)$/i],
 ["Diaspora", /^(a2itv|a2inaija|diaspora24)$/i],
 ["Éducation et jeunesse", /^(canaleducation|drtstv|senjeunestv|teleecole|teleucb)$/i],
 ["Web TV", /^(2atv|313digital|ecomediatv|onenationtv|publicsntv|rtmdtv|siweultv|sunugal24|telesenegaltv|terangasenegaltv|wanneltv|wf1tv|xalaattv)$/i],
];
function senegalGroup(x){
 const id=(x.id.split(".")[0]||"").replace(/[^a-z0-9]/gi,"");
 const category=SN_GROUPS.find(([,r])=>r.test(id))?.[0]||
   (isSports(x)?"Sports":/religious|religion/i.test(x.category)?"Religieuses":/music|culture|entertainment/i.test(x.category)?"Culture et divertissement":/education|kids/i.test(x.category)?"Éducation et jeunesse":/news|business/i.test(x.category)?"Information":"Web TV");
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
const SN_ORIGINS=["sen-gt.com","acangroup.org","sunnahmediagroupe.com","imediasn.com","endour.net","goccn.cloud","streamlock.net","streamakaci.tv","d24tv.com","play.video.primcast.com","rezopro.playerlive.nl","live.babslab.tech"];
function snCandidate(x){return x.code==="SN"&&admissible(x)&&!x.url.includes("?")&&domainAllowed(x.url,SN_ORIGINS);}
const channelKey=x=>x.id.split("@")[0].toLowerCase();
async function verifiedSenegal(direct,upstream,metadata,tracker,old){
 const known=parse(direct,"Diffuseurs SN"),listed=parse(upstream,"IPTV-org SN");
 const previous=old?parse(old,"Édition précédente").filter(x=>x.code==="SN"):[];
 const logos=new Map(metadata.filter(x=>x.logo).map(x=>[channelKey(x),x.logo]));
 const report=await Promise.all(tracker.channels.map(async row=>{
   const discovery=await discover(row);
   row.sourceChecks=discovery.findings;
   const combined=[...discovery.candidates,...(row.publicCandidates||[])];
   row.publicCandidates=[...new Map(combined.map(x=>[x.url,x])).values()].slice(0,8);
   return row;
 }));
 const tracked=report.flatMap(row=>row.publicCandidates.map(x=>({id:row.id,name:row.name,url:x.url,logo:"",code:"SN",category:row.category,source:"Diffuseurs SN"})));
 const seen=new Set(),candidates=[];
 for(const x of [...known,...tracked,...listed,...previous]){
   if(!snCandidate(x)||seen.has(x.url))continue;seen.add(x.url);
   if(!x.logo)x.logo=logos.get(channelKey(x))||"";
   candidates.push(x);
 }
 const checks=await Promise.all(candidates.map(async x=>[x,await probe(x.url,SN_ORIGINS)]));
 const valid=[],ids=new Set();const health=tracker.otherChannelHealth||{};
 const oldByKey=new Map(previous.map(x=>[channelKey(x),x]));
 for(const [x,test] of checks){
   const key=channelKey(x);if(test.ok&&!ids.has(key)){ids.add(key);valid.push(x);}
 }
 const testedKeys=new Set(checks.map(([x])=>channelKey(x)));
 for(const key of testedKeys){
   const attempts=checks.filter(([x])=>channelKey(x)===key);
   const oldItem=oldByKey.get(key);
   const row=report.find(r=>channelKey(r)===key);
   const oldHealth=row||health[key]||{};
   const chosen=valid.find(x=>channelKey(x)===key);
   const failures=chosen?0:(oldHealth.consecutiveFailures||0)+1;
   const blocked=attempts.some(([,t])=>t.restricted);
   // A previously published feed may survive at most two transient failures. It
   // stays explicitly labelled intermittent; newly discovered links must pass.
   if(!chosen&&oldItem&&snCandidate(oldItem)&&!blocked&&failures<=2){
     valid.push({...oldItem,source:"SN intermittent"});ids.add(key);
   }
   const selected=valid.find(x=>channelKey(x)===key);
   const details={consecutiveFailures:failures,lastCheckAt:new Date().toISOString(),
     tests:attempts.map(([x,t])=>({url:x.url,...t})),resolution:chosen?attempts.find(([x])=>x.url===chosen.url)?.[1].resolution||null:null,
     status:chosen?( /Not 24\/7/i.test(chosen.name)?"Disponible de manière intermittente":"Validée et intégrée") : selected?"Disponible de manière intermittente":"Flux inaccessible",
     included:Boolean(selected),selectedURL:selected?.url||null};
   if(row)Object.assign(row,details,{availability:chosen?"Manifeste live, progression vérifiée à distance":selected?"Ancien flux conservé provisoirement; échec du test":"Échec ou restriction du manifeste",nextAction:"Recontrôler au prochain passage; rechercher un secours public autorisé."});
   else health[key]=details;
 }
 for(const row of report){
   const key=channelKey(row);if(testedKeys.has(key))continue;
   row.included=false;row.selectedURL=null;
   if(row.sourceChecks.some(x=>x.temporaryReferences>0))row.status="Flux temporaire";
   else if(row.sourceChecks.some(x=>x.unreviewedReferences>0))row.status="Flux public identifié, à vérifier";
   if(row.sourceChecks.length)row.lastCheckAt=new Date().toISOString();
 }
 tracker.otherChannelHealth=health;tracker.lastAutomaticCheckAt=new Date().toISOString();
 tracker.summary={priorityTotal:report.length,priorityIncluded:report.filter(r=>r.included).length,senegalIncluded:valid.length,manifestCandidates:checks.length,progressingManifests:checks.filter(([,t])=>t.ok).length};
 console.log("SN: "+JSON.stringify(tracker.summary));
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
  let old="";try{old=await readFile(resolve(ROOT,"SeptOpus_TV.m3u"),"utf8")}catch(e){if(e.code!=="ENOENT")throw e;}
  const tracker=JSON.parse(await readFile(resolve(ROOT,"senegal_channel_tracker.json"),"utf8"));
  const mandatory=["rts1.sn","rts2.sn","rts3.sn","rts4.sn","rts5.sn","2stv.sn","tfm.sn","sentv.sn","walftv.sn"];
  const trackedIds=new Set(tracker.channels.map(channelKey));
  if(tracker.channels.length<26||trackedIds.size!==tracker.channels.length||mandatory.some(id=>!trackedIds.has(id)))
    throw new Error("Inventaire SN prioritaire incomplet");
  const senegal=await verifiedSenegal(direct,sources.sn,metadata,tracker,old);
  const result=select({...sources,seed,senegal});
  const output=render(result);
  // Prevent large catalogue drops; retain the last successful edition when a provider is unstable.
  const oldCount=(old.match(/^#EXTINF:/gm)||[]).length;
  const oldSN=old?(old.match(/^#EXTINF:.*tvg-country="SN"/gm)||[]).length:0;
  if(oldSN&&senegal.length<Math.ceil(oldSN/2))throw new Error("Senegal catalogue dropped by more than half; prior edition retained");
  if(oldCount&&result.length<oldCount*0.75)throw new Error("Catalogue dropped by more than 25%; existing edition retained");
  if((output.match(/^#EXTINF:/gm)||[]).length!==result.length||new Set(result.map(x=>x.url)).size!==result.length)throw new Error("Output validation failed");
  const stats={...summarize(result),senegalPriority:tracker.summary};
  await atomicWrite(resolve(ROOT,"SeptOpus_TV.m3u"),output);
  await atomicWrite(resolve(ROOT,"stats.json"),JSON.stringify(stats,null,2)+"\n");
  await atomicWrite(resolve(ROOT,"senegal_channel_tracker.json"),JSON.stringify(tracker,null,2)+"\n");
  console.log(JSON.stringify(stats,null,2));
}
if(process.argv.includes("--self-test")){
  const sample='#EXTM3U\n#EXTINF:-1 tvg-id="Demo.sn@SD" group-title="General",Demo, Télé\nhttps://example.org/demo.m3u8\n';
  const [x]=parse(sample,"test");
  if(x.name!=="Demo, Télé"||x.code!=="SN"||!admissible(x)||grouping(x)!=="Sénégal | Web TV")throw new Error("Parser test failed");
  if(admissible({...x,url:"https://example.org/demo.m3u8?jwt=secret"})||admissible({...x,name:"beIN Sports 1"})||admissible({...x,name:"Demo [Geo-blocked]"}))throw new Error("Safety filter test failed");
  if(grouping({...x,code:"FR",name:"FIFA+ French",category:"Sports"})!=="SPORTS | FIFA+")throw new Error("Sports grouping test failed");
  if(grouping({...x,id:"BantambaTV.sn@SD",code:"SN",category:"Sports"})!=="Sénégal | Sports"||grouping({...x,id:"AhlouSunnahTV.sn@SD"})!=="Sénégal | Religieuses"||grouping({...x,id:"LougaTV.sn@SD"})!=="Sénégal | Régionales et communautaires")throw new Error("Senegal grouping failed");
  if(!snCandidate({...x,url:"https://stream.sen-gt.com/test.m3u8"})||snCandidate({...x,url:"https://stream.sen-gt.com/test.m3u8?wmsAuthSign=xyz"}))throw new Error("Senegal domain filter failed");
  await senegalSelfTest();
  console.log("Self-tests passed");
}else await main();

