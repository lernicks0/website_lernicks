// Bundle the exact same patch tested against the local templates. No document data.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {patch,strip,block}=require('../design/build-lake.cjs');
const entries=[
  ['main','main/index.html',1149],
  ['note','telegram-notes/public/index.html',3000],
  ['tbl','tbl/index.html',1148],
  ['mk','mk/index.html',1151],
  ['document','mk/document.html',null]
];
function install() {
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const {execFileSync}=require('node:child_process');
  const mode=process.argv[2];
  assert.ok(mode==='--check'||mode==='--apply');
  const live='/root';
  const files=entries.map(([site,file,port])=>{
    const target=path.join(live,file);
    assert.equal(fs.realpathSync(target),target);
    const before=fs.readFileSync(target,'utf8');
    const after=patch(before,site);
    assert.ok(patch(after,site)===after);
    for (const m of after.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(m[1],{filename:file});
    console.log(before===after?'Current':'Validated',file);
    return {target,file,port,before,after};
  });
  if(mode==='--check') return console.log('LAKE_CHECK_SUCCESS');
  const changed=files.filter(f=>f.before!==f.after);
  if (!changed.length) return console.log('LAKE_ALREADY_INSTALLED');
  const backup=fs.mkdtempSync('/root/lake-code-backup-');
  console.log('Backup',backup);
  for(const f of changed) {
    f.back=path.join(backup,f.file);
    fs.mkdirSync(path.dirname(f.back),{recursive:true});
    execFileSync('cp',['-a',f.target,f.back]);
    assert.ok(fs.readFileSync(f.back,'utf8')===f.before);
  }
  const applied=[];
  function replace(f,html) {
    const temp=f.target+'.lake-'+process.pid;
    const stat=fs.statSync(f.back);
    fs.writeFileSync(temp,html,{flag:'wx',mode:0o600});
    fs.chownSync(temp,stat.uid,stat.gid);
    fs.chmodSync(temp,stat.mode & 0o777);
    fs.renameSync(temp,f.target);
  }
  try {
    for (const f of changed) {
      assert.ok(fs.readFileSync(f.target,'utf8')===f.before,'Concurrent edit: '+f.file);
      replace(f,f.after);
      applied.push(f);
    }
    for(const f of files) {
      assert.ok(fs.readFileSync(f.target,'utf8')===f.after);
      if(f.port) {
        const html=execFileSync('curl',['-fsS','--max-time','12','http://127.0.0.1:'+f.port+'/'],{encoding:'utf8'});
        assert.ok(html.includes(block),'Origin did not serve the new theme: '+f.file);
      }
    }
    console.log('LAKE_DEPLOY_SUCCESS',backup);
  } catch (err) {
    for(const f of applied.reverse()) {
      try {
        if(fs.readFileSync(f.target,'utf8')===f.after) replace(f,f.before);
        else console.error('Skipped concurrent edit',f.file);
      } catch (rollback) {console.error('Restore from backup',f.back,rollback.message)}
    }
    throw err;
  }
}
const source=`const assert=require('node:assert/strict');
const entries=${JSON.stringify(entries)};
const block=${JSON.stringify(block)};
${strip}
${patch}
(${install})();
`;
new vm.Script(source);
const sh=`#!/usr/bin/env bash
set -Eeuo pipefail
umask 077
[[ $(id -u) == 0 ]] || { echo 'Use sudo bash'; exit 1; }
mode=${'${1:---check}'}
[[ "$mode" == --check || "$mode" == --apply ]] || exit 2
if ! command -v node >/dev/null; then
  set +u
  . /root/.nvm/nvm.sh --no-use
  nvm use --silent default >/dev/null || nvm use --silent node >/dev/null
  set -u
fi
command -v curl >/dev/null
exec 9>/root/.lernicks-lake.lock
flock -n 9
node - "$mode" <<'LAKE_BUNDLE'
${source}LAKE_BUNDLE
`;
fs.writeFileSync(path.join(__dirname,'install-lake-20261214.sh'), sh);
console.log(require('node:crypto').createHash('sha256').update(sh).digest('hex'));
