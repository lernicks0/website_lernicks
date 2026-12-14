// Exercise the self-contained installer against an in-memory server filesystem.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {strip,patch,pages}=require('../design/build-lake.cjs');
const root=path.resolve(__dirname,'..');
const file=fs.readFileSync(path.join(root,'deploy/install-lake-20261214.sh'),'utf8');
const payload=new vm.Script(file.split("<<'LAKE_BUNDLE'\n")[1].split('\nLAKE_BUNDLE')[0]);
const targets=['main/index.html','telegram-notes/public/index.html','tbl/index.html','mk/index.html','mk/document.html'].map(s=>'/root/'+s);
const expected=pages.map(([,name])=>fs.readFileSync(path.join(root,name),'utf8'));
async function test() {
  if(process.argv.includes('--compare-public')) {
    await Promise.all(['','note.','tbl.','mk.'].map(async(sub,i)=>{
      const res=await fetch('https://'+sub+'lernicks.cn/',{signal:AbortSignal.timeout(15000)});
      assert.equal(res.status,200);
      const html=await res.text();
      expected[i]=patch(html,pages[i][0]);
      assert.ok(strip(expected[i])===html);
    }));
  }
  const before=expected.map(strip);
  const files=new Map(targets.map((file,i)=>[file,before[i]]));
  const disk={
    realpathSync:s=>s,mkdtempSync:()=>'/root/backup',mkdirSync(){},readFileSync:s=>files.get(s),
    statSync:()=>({mode:0o644,uid:0,gid:0}),chownSync(){},chmodSync(){},
    writeFileSync:(s,data)=>files.set(s,data),renameSync:(a,b)=>{files.set(b,files.get(a));files.delete(a)}
  };
  let fail=false;
  function execFileSync(cmd,args) {
    if(cmd==='cp')return files.set(args[2],files.get(args[1]));
    assert.equal(cmd,'curl');
    const index=[1149,3000,1148,1151].indexOf(+new URL(args.at(-1)).port);
    return fail&&index===2?'stale HTML':files.get(targets[index]);
  }
  function run(mode) {
    payload.runInNewContext({require:id=>id==='node:path'?path.posix:id==='node:fs'?disk:id==='node:child_process'?{execFileSync}:require(id),
      process:{argv:['node','-',mode],pid:100},console:{log(){},error:console.error}});
  }
  const verify=values=>assert.ok(targets.every((file,i)=>files.get(file)===values[i]));
  run('--check');verify(before);
  fail=true;assert.throws(()=>run('--apply'),/Origin did not serve/);verify(before);
  fail=false;run('--apply');verify(expected);run('--apply');verify(expected);
  files.set(targets[1],'unrecognised');assert.throws(()=>run('--apply'),/Unexpected template/);
  console.log('PASS: installer checks, origin failure rollback, exact output, repeat apply and unknown markup rejection.');
}
test().catch(e=>{console.error(e.message);process.exitCode=1});
