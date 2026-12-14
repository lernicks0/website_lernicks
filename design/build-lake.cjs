const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8').replace(/\r\n/g, '\n');
const repo = !fs.existsSync(path.join(root,'main-site/index.html'));
const pages = [
  ['main', repo ? 'main/index.html' : 'main-site/index.html'],
  ['note', repo ? 'public/index.html' : 'note-site/index.html'],
  ['tbl', repo ? 'tbl/index.html' : 'tbl-site/index.html'],
  ['mk', repo ? 'mk/index.html' : 'mk-site/index.html'],
  ['document', repo ? 'mk/document.html' : 'mk-site/document.html']
];
const svg = encodeURIComponent(read('lake.svg').replace(/<!--[^]*?-->/g,'').replace(/>\s+</g,'><')).replaceAll("'",'%27');
const css = read('lake.css').replace('LAKE_SCENE', () => svg);
const js = read('lake.js').replace('/* STATIONERY */', () => read('lake-icons.js'));
new vm.Script(js);
const block = '<!-- LAKE START -->\n<style id="lake-style">\n'+css+'</style>\n<script id="lake-design">\n'+js+'</script>\n<!-- LAKE END -->\n';

function strip(html) {
  return html.replace(/<!-- LAKE START -->[^]*?<!-- LAKE END -->\r?\n/g, '')
    .replace(/( *)\/\* lake choices \*\/[^\n]*\r?\n/, '')
    .replace("value === 'astra' || value === 'lake'", "value === 'astra'")
    .replace("isNote && value !== 'astra' && value !== 'lake'", "isNote && value !== 'astra'");
}
function patch(html, site, layer=block) {
  const clean = strip(html);
  assert.ok(clean.includes('data-astra-site="'+site+'"') && clean.includes('id="folio-design"'), 'Unexpected template: '+site);
  const updated = clean.replace(/^( *)var selected = '(?:classic|astra)';/m,
    (line, indent) => line+'\n'+indent+"/* lake choices */ if (window.CSS && CSS.supports('selector(&)') && CSS.supports('selector(:has(*))')) { choices[0][1] = '纸页'; choices.unshift(['lake', '山湖']); selected = 'lake'; }")
    .replace("isNote && value !== 'astra'", "isNote && value !== 'astra' && value !== 'lake'")
    .replace("root.classList.toggle('astra', value === 'astra');", "root.classList.toggle('astra', value === 'astra' || value === 'lake');")
    .replace('</head>', () => layer+'</head>');
  for (const marker of ['/* lake choices */', "|| value === 'lake'", 'id="lake-style"']) assert.equal(updated.split(marker).length, 2, site+' '+marker);
  assert.ok(strip(updated) === clean, 'Non-design markup changed: '+site);
  return updated;
}
if (require.main === module) {
  const outputs = pages.map(([site,file]) => {
    const target = path.join(root,file);
    const result = patch(fs.readFileSync(target,'utf8'),site);
    assert.ok(patch(result,site) === result);
    return [target,result];
  });
  for (const [file,html] of outputs) fs.writeFileSync(file,html);
}
module.exports = {pages, patch, strip, block};
