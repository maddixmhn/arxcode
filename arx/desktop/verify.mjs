import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { mkdtempSync, writeFileSync, rmSync, existsSync } from "node:fs"
import { join, resolve } from "node:path"
import register from "./actions.cjs"

const root = mkdtempSync(resolve(".arx-check-"))
const cwd = join(root, "job")
function git(dir, ...args) {
  return execFileSync("git", args, {cwd: dir, encoding:"utf8", stdio:["ignore","pipe","pipe"]})
}
try {
  git(root,"init","-q")
  writeFileSync(join(root,"one"),"base")
  writeFileSync(join(root,"two"),"base")
  git(root,"add","one","two")
  git(root,"-c","commit.gpgSign=false","commit","-qm","fixture")
  git(root,"worktree","add","--detach",cwd,"HEAD")
  const session = {directory:cwd,serverId:"local",id:"job"}
  const commands = {}
  let file = "one"
  let confirm = () => true
  let opened
  let alert
  const services = {
    App:{Platform:"linux",Locale:()=>"fa",Version:"test"},
    System:{OpenExternal:url=>opened=url},
    Dialog:{ConfirmAsync:()=>confirm(),AlertAsync:spec=>alert=spec.body},
    Sessions:{Routed:()=>session},
    Process:{RunAsync:spec=>({ok:true,stdout:git(spec.cwd,...spec.args)})},
  }
  register({GetService:name=>services[name],AddCommand:c=>commands[c.id]=c},()=>file)
  const stage = commands["arx-stage"].run
  const refuse = commands["arx-refuse"].run
  assert.match(commands["arx-stage"].title,/فایل/)
  await commands["arx-releases"].run()
  assert.match(opened,/\/arxcode\/releases$/)
  writeFileSync(join(cwd,file),"new")
  writeFileSync(join(cwd,"two"),"other")
  session.busy=true
  await stage()
  session.busy=false
  session.serverId="remote"
  await stage()
  session.serverId="local"
  confirm=()=>false
  await stage()
  confirm=()=>{writeFileSync(join(cwd,file),"changed"); return true}
  await stage()
  assert.equal(git(cwd,"diff","--cached","--name-only"),"")
  confirm=()=>true
  await stage()
  assert.equal(git(cwd,"diff","--cached","--name-only"),"one\n",alert)
  file="two"
  await refuse()
  assert.equal(git(cwd,"show","stash:two"),"other")
  assert.equal(git(cwd,"diff","--name-only"),"",alert)
  assert.equal(git(cwd,"show",":one"),"changed")
  file="new file"
  writeFileSync(join(cwd,file),"created")
  await refuse()
  assert.equal(existsSync(join(cwd,file)),false,alert)
  assert.equal(git(cwd,"show","stash^3:new file"),"created")
  assert.equal(git(root,"show","HEAD:one"),"base")
  console.log("Review and release commands passed")
} finally {
  rmSync(root,{recursive:true,force:true})
}
