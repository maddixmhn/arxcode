import {test} from 'node:test';import assert from 'node:assert/strict';
import {origin,reuse,score,choose,compare,proposals,catalog,run} from '../radar.mjs';
const day=864e5,now=Date.parse('2026-12-27'),r=(repo,o={})=>({repo,field:'a',stars:10,pushed:new Date(now).toISOString(),topics:[],about:'',licence:'MIT',archived:false,...o});
test('origin: language, then location, then the only translation',()=>{
 assert.equal(origin({readme:'این یک پنل کامل برای عبور از فیلترینگ است و روی ورکر اجرا می‌شود'}),'iran');assert.equal(origin({readme:'这是一个基于边缘计算的隧道面板'.repeat(4)}),'china');
 assert.equal(origin({readme:'a panel',location:'Moscow'}),'russia');assert.equal(origin({readme:'[fa](README.fa.md)'}),'iran');assert.equal(origin({readme:'README.fa.md README.zh.md'}),'world');});
test('licence in plain words',()=>{assert.equal(reuse('MIT'),'free to use');assert.equal(reuse('AGPL-3.0'),'our code must be open too');assert.equal(reuse(null),'no licence: ideas only');assert.match(reuse('NOASSERTION'),/read/);});
test('old projects sink',()=>assert.ok(score(r('x',{stars:100}),now)>score(r('y',{stars:900,pushed:new Date(now-400*day).toISOString()}),now)));
test('each group gets its own places',()=>assert.deepEqual(choose([{origin:'iran',n:1},{origin:'iran',n:2},{origin:'china',n:3}],{keep:1,groups:['iran','china']}).map(x=>x.n),[1,3]));
test('what is new',()=>{const a={projects:[r('o/a'),r('o/b')]},b={at:'2026-12-27',projects:[r('o/a',{archived:true,topics:['zed9']}),r('o/c',{topics:['zed9'],about:'x|y\n<b>'})]},d=compare(a,b);
 assert.deepEqual([d.added.map(x=>x.repo),d.gone.map(x=>x.repo),d.archived.map(x=>x.repo),d.words],[['o/c'],['o/b'],['o/a'],[['zed9',2]]]);const p=proposals(d,b);assert.match(p,/- \[ \] \[o\/c\]/);assert.doesNotMatch(p,/<b>/);
 assert.match(proposals(compare(b,b),b),/Nothing new/);assert.match(proposals(null,b),/First run/);assert.match(catalog({fields:{a:{title:'T'}}},b),/## T \(2\)/);});
test('a refused request is tried again, forks and unwanted words stay out',async()=>{let n=0;const item=(full_name,o={})=>({full_name,name:full_name,stargazers_count:1,pushed_at:'2026-12-01',topics:[],description:'panel',...o});
 const get=async()=>n++?{ok:true,json:async()=>({items:[item('a/ok'),item('a/fork',{fork:true}),item('a/no',{description:'awesome panel'})]})}:{ok:false,status:403,headers:new Headers()};
 const d=await run({fields:{f:{queries:['q'],keep:9,not:'awesome'}}},{get,now,wait:async()=>{}});assert.deepEqual(d.projects.map(x=>x.repo),['a/ok']);assert.equal(n,2);});
