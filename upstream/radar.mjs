// Finds the projects worth watching in each field, what is new since last time, and what to look at next.
// node radar.mjs          reads radar.json, writes catalog.json, CATALOG.md and PROPOSALS.md
// It only reads GitHub. It never downloads or merges code.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const DAY=864e5;
export const script=t=>{
 const n=re=>(t.match(re)||[]).length,c={iran:n(/[\u0600-\u06ff]/g),china:n(/[\u4e00-\u9fff]/g),russia:n(/[\u0400-\u04ff]/g)},latin=n(/[a-z]/gi);
 const [k,v]=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];
 return v>40&&v>latin*.08?k:null;
};
const PLACE={iran:/\biran|tehran|ایران/i,china:/china|beijing|shanghai|shenzhen|hangzhou|guangzhou|中国/i,russia:/russia|moscow|petersburg|росси|москва/i};
/** Where a project comes from: what it is written in, then where its owner says they live, then the only translation it offers. */
export function origin({text='',readme='',location=''}){
 const own=script(readme)||script(text.repeat(3));if(own)return own;
 for(const [k,re] of Object.entries(PLACE))if(re.test(location))return k;
 const has={iran:/README[._-]?(fa|farsi|persian)|\/fa\/|فارسی/i.test(readme),china:/README[._-]?(zh|cn)|中文/i.test(readme),russia:/README[._-]?ru|Русский/i.test(readme)};
 const only=Object.keys(has).filter(k=>has[k]);return only.length===1?only[0]:'world';
}
const FREE=/^(MIT|Apache-2\.0|BSD|ISC|MPL|Unlicense|CC0|0BSD|WTFPL)/,SHARE=/^(A?GPL|LGPL|EUPL)/;
export const reuse=l=>FREE.test(l||'')?'free to use':SHARE.test(l||'')?'our code must be open too':l==='NOASSERTION'?'own terms, read them':'no licence: ideas only';
/** Stars count, but a project nobody has touched for a year sinks. */
export const score=(r,now)=>r.stars*Math.max(.05,1-Math.max(0,now-Date.parse(r.pushed)-60*DAY)/(300*DAY));
export function choose(list,{keep,groups}){
 if(!groups)return list.slice(0,keep);
 return groups.flatMap(g=>list.filter(r=>r.origin===g).slice(0,keep));
}
/** What changed: projects not seen before, projects that disappeared or were archived, and technology words that are new. */
export function compare(before,after){
 if(!before)return null;
 const old=new Map(before.projects.map(r=>[r.repo,r])),now=new Map(after.projects.map(r=>[r.repo,r])),words=x=>{const m=new Map();for(const r of x.projects)for(const t of new Set(r.topics))m.set(t,(m.get(t)||0)+1);return m;};
 const a=words(before),b=words(after);
 return {added:after.projects.filter(r=>!old.has(r.repo)),gone:before.projects.filter(r=>!now.has(r.repo)),archived:after.projects.filter(r=>r.archived&&!old.get(r.repo)?.archived),
  words:[...b].filter(([t,n])=>n>=2&&!a.has(t)).sort((x,y)=>y[1]-x[1])};
}
const cell=s=>String(s||'').replace(/\|/g,'/').replace(/[<>\r\n]+/g,' ').trim(),link=r=>`[${r.repo}](https://github.com/${r.repo})`;
export function catalog(cfg,data){
 let o=`# Catalog\n\n${data.at.slice(0,10)}. ${data.projects.length} projects. Order: stars, lowered for projects without recent work. Origin is an estimate from language and location.\n`;
 for(const [id,c] of Object.entries(cfg.fields)){
  const rows=data.projects.filter(r=>r.field===id);
  for(const g of c.groups||[null]){const list=g?rows.filter(r=>r.origin===g):rows;o+=`\n## ${c.title}${g?`: ${g}`:''} (${list.length})\n\n| | Project | Stars | Language | Licence | Reuse | Last work | |\n|---|---|---|---|---|---|---|---|\n`+list.map((r,i)=>`| ${i+1} | ${link(r)} | ${r.stars} | ${cell(r.language)} | ${cell(r.licence)||'none'} | ${reuse(r.licence)} | ${r.pushed.slice(0,10)} | ${r.archived?'archived. ':''}${cell(r.about).slice(0,110)} |`).join('\n')+'\n';}
 }
 return o;
}
export function proposals(diff,data){
 if(!diff)return `# Proposals\n\nFirst run on ${data.at.slice(0,10)}. The next one compares with it.\n`;
 const part=(t,l,f)=>l.length?`\n## ${t}\n\n${l.map(f).join('\n')}\n`:'';
 const o=part('New projects to look at',diff.added,r=>`- [ ] ${link(r)}, ${r.field}, ${r.stars} stars, ${reuse(r.licence)}: ${cell(r.about).slice(0,140)}`)
  +part('New technology words',diff.words,([w,n])=>`- [ ] \`${cell(w)}\` in ${n} projects`)+part('Archived',diff.archived,r=>`- ${link(r)}`)+part('No longer in the list',diff.gone,r=>`- ${link(r)}`);
 return `# Proposals\n\n${data.at.slice(0,10)}. Tick what goes into the next version.\n${o||'\nNothing new.\n'}`;
}

export async function run(cfg,{token,now=Date.now(),get=fetch,wait=ms=>new Promise(r=>setTimeout(r,ms))}){
 const api=async p=>{for(let i=0;i<4;i++){const r=await get(`https://api.github.com/${p}`,{headers:{accept:'application/vnd.github+json',...(token?{authorization:`Bearer ${token}`}:{})},signal:AbortSignal.timeout(20000)});
  if(r.ok)return r.json();if(r.status===404)return null;if(r.status!==403&&r.status!==429&&r.status<500)throw Error(`GitHub ${r.status} for ${p}`);
  await wait(Math.min(65e3,Math.max(2e3,Number(r.headers.get('x-ratelimit-reset'))*1e3-Date.now()+1e3||5e3)));}throw Error(`GitHub keeps refusing ${p}`);};
 const taken=new Set(cfg.skip||[]),projects=[],people=new Map();
 for(const [field,c] of Object.entries(cfg.fields)){
  const found=new Map();
  for(const q of c.queries){const d=await api(`search/repositories?per_page=100&sort=stars&q=${encodeURIComponent(q)}`);for(const r of d?.items||[])found.set(r.full_name,r);}
  for(const n of c.always||[]){const r=found.get(n)||await api(`repos/${n}`);if(r)found.set(r.full_name,r);}
  const always=new Set((c.always||[]).map(x=>x.toLowerCase())),no=c.not?new RegExp(c.not,'i'):null,yes=c.must?new RegExp(c.must,'i'):null;
  let list=[...found.values()].filter(r=>!taken.has(r.full_name)&&(always.has(r.full_name.toLowerCase())||!r.fork&&(!no?.test(`${r.full_name} ${r.description}`))&&(!yes||yes.test(`${r.name} ${r.description} ${r.topics}`))))
   .map(r=>({field,repo:r.full_name,stars:r.stargazers_count,language:r.language,licence:r.license?.spdx_id||null,pushed:r.pushed_at,archived:r.archived,topics:r.topics||[],about:r.description||'',always:always.has(r.full_name.toLowerCase())}))
   .sort((a,b)=>b.always-a.always||score(b,now)-score(a,now));
  if(c.groups){list=list.slice(0,c.look||160);for(let i=0;i<list.length;i+=16)await Promise.all(list.slice(i,i+16).map(async r=>{
   const who=r.repo.split('/')[0];if(!people.has(who))people.set(who,api(`users/${who}`));
   const [d,u]=await Promise.all([api(`repos/${r.repo}/readme`),people.get(who)]);r.origin=origin({text:r.about,readme:d?Buffer.from(d.content||'','base64').toString().replace(/```[\s\S]*?```|https?:\S+/g,m=>m.startsWith('http')?m:''):'',location:u?.location||''});}));}
  for(const r of choose(list,c)){delete r.always;taken.add(r.repo);projects.push(r);}
 }
 return {at:new Date(now).toISOString(),projects};
}
if(import.meta.url===pathToFileURL(process.argv[1]||'').href){
 const at=f=>new URL(f,import.meta.url),read=async f=>{try{return JSON.parse(await readFile(at(f)));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
 const cfg=await read('./radar.json'),before=await read('./catalog.json'),after=await run(cfg,{token:process.env.GH_TOKEN});
 if(!after.projects.length)throw Error('Nothing found; keeping the old catalog');
 const diff=compare(before,after);
 await writeFile(at('./catalog.json'),JSON.stringify(after,null,1)+'\n');await writeFile(at('./CATALOG.md'),catalog(cfg,after));await writeFile(at('./PROPOSALS.md'),proposals(diff,after));
 console.log(Object.entries(Object.groupBy(after.projects,r=>r.field+(r.origin?`/${r.origin}`:''))).map(([k,v])=>`${k} ${v.length}`).join('\n'));if(diff)console.log(`new ${diff.added.length}, words ${diff.words.length}`);
}
