import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,mkdir,writeFile,readFile,copyFile,chmod,realpath} from 'node:fs/promises';import {existsSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
const script=new URL('../base-update.sh',import.meta.url).pathname;
async function world(ourEdit,theirEdit){
 const root=await realpath(await mkdtemp(join(tmpdir(),'base-'))),env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!k.startsWith('GIT_')));
 Object.assign(env,{GIT_CONFIG_GLOBAL:'/dev/null',GIT_AUTHOR_NAME:'t',GIT_AUTHOR_EMAIL:'t@t',GIT_COMMITTER_NAME:'t',GIT_COMMITTER_EMAIL:'t@t',PATH:`${root}/bin:${process.env.PATH}`});
 const run=(cwd,c,...a)=>spawnSync(c,a,{cwd,env,encoding:'utf8'}),git=(cwd,...a)=>{const r=run(cwd,'git',...a);assert.equal(r.status,0,r.stderr);return r.stdout.trim();};
 const put=async(d,o)=>{for(const [f,t] of Object.entries(o)){await mkdir(join(root,d,f,'..'),{recursive:true});await writeFile(join(root,d,f),t);}};
 const lines=Array.from({length:30},(_,i)=>`line ${i}`);
 await put('them',{'a.txt':lines.join('\n'),'paid/x.txt':'x','gone.txt':'g','.github/w.yml':'theirs'});git(root,'init','-q','-b','main','them');git(join(root,'them'),'config','uploadpack.allowAnySHA1InWant','true');git(join(root,'them'),'add','-A');git(join(root,'them'),'commit','-qm','1');const old=git(join(root,'them'),'rev-parse','HEAD');
 git(root,'clone','-q','them','us');const us=join(root,'us');git(us,'rm','-rq','paid','gone.txt');await put('us',{'a.txt':ourEdit(lines).join('\n'),'mine.txt':'m','.github/w.yml':'ours'});await mkdir(join(us,'up'));await copyFile(script,join(us,'up/base-update.sh'));await chmod(join(us,'up/base-update.sh'),0o755);await writeFile(join(us,'up/base.tsv'),`o/r\t${old}\tv1\t.github paid\n`);git(us,'add','-A');git(us,'commit','-qm','ours');
 await put('them',{'a.txt':theirEdit(lines).join('\n'),'paid/y.txt':'y','gone.txt':'changed','new.txt':'n','.github/w.yml':'theirs 2'});git(join(root,'them'),'add','-A');git(join(root,'them'),'commit','-qm','2');const next=git(join(root,'them'),'rev-parse','HEAD');
 await put('bin',{gh:`#!/bin/sh\ncase "$2" in */releases/latest) echo v2;; */commits/*) echo ${next};; *) echo "ahead 1";; esac\n`});await chmod(join(root,'bin/gh'),0o755);
 git(us,'config',`url.${join(root,'them')}.insteadOf`,'https://github.com/o/r.git');
 return {us,git,r:run(us,join(us,'up/base-update.sh'),join(root,'report.md')),read:f=>readFile(join(us,f),'utf8')};
}
const edit=(i,t)=>l=>l.map((x,k)=>k===i?t:x);
test('both sides are kept, deleted and skipped folders stay as we have them',async()=>{
 const w=await world(edit(2,'ours'),edit(25,'theirs'));assert.equal(w.r.status,0,w.r.stderr+w.r.stdout);const a=await w.read('a.txt');assert.match(a,/ours/);assert.match(a,/theirs/);
 assert.equal(await w.read('.github/w.yml'),'ours');assert.equal(await w.read('new.txt'),'n');assert.equal(await w.read('mine.txt'),'m');for(const f of ['paid','gone.txt'])assert.ok(!existsSync(join(w.us,f)),f);
 assert.match(await w.read('up/base.tsv'),/v2/);assert.equal(w.git(w.us,'diff','--name-only'),'');
});
test('a real disagreement changes nothing and names the file',async()=>{const w=await world(edit(5,'ours'),edit(5,'theirs'));assert.equal(w.r.status,2,w.r.stderr);assert.match(w.r.stdout,/1 files need a person:\n\n- a\.txt/);assert.equal(w.git(w.us,'status','--porcelain'),'');});
