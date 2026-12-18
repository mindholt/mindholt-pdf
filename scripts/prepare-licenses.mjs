#!/usr/bin/env node
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

const root=process.cwd();
const target=process.argv[2]??'public';
if (!['public', 'out'].includes(target)) throw new Error('Expected public or out license target');
const dest=join(root,target,'licenses');
rmSync(dest,{recursive:true,force:true});
mkdirSync(dest,{recursive:true});
const copy=(from,to)=>{if(existsSync(join(root,from))){mkdirSync(join(dest,to.split('/').slice(0,-1).join('/')),{recursive:true});cpSync(join(root,from),join(dest,to));return true}return false};
copy('LICENSE','AGPL-3.0.txt');
for(const [pkg,file,out] of [['pdf-lib','LICENSE.md','pdf-lib.txt'],['pdfjs-dist','LICENSE','pdfjs-dist.txt'],['pdfjs-dist-legacy','LICENSE','pdfjs-dist-legacy.txt'],['tesseract.js','LICENSE.md','tesseract-js.txt'],['jspdf','LICENSE','jspdf.txt'],['html2canvas','LICENSE','html2canvas.txt'],['jszip','LICENSE.markdown','jszip.txt']])copy(join('node_modules',pkg,file),`third-party/${out}`);
for(const f of ['node_modules/next/license.md'])copy(f,`third-party/next.txt`);
for(const path of ['node_modules/@matbee/libreoffice-converter/package.json','node_modules/@matbee/libreoffice-converter/README.md']){
 const text=readFileSync(join(root,path),'utf8');if(path.endsWith('package.json')&&!text.includes('"license": "MPL-2.0"'))throw new Error('Unexpected LibreOffice converter license metadata');
}
const notice=(name,text)=>writeFileSync(join(dest,name),text+'\n');
notice('MPL-2.0-Notice.txt','MPL-2.0 applies to @matbee/libreoffice-converter 2.6.0. This release includes its distributed browser JavaScript and supporting source files under third-party/libreoffice-converter/. This notice is not the license text. Canonical full license: https://www.mozilla.org/en-US/MPL/2.0/ .');
notice('LICENSE-STATUS.txt','MindHolt PDF is licensed under AGPL-3.0. The complete corresponding source code is publicly available at https://github.com/mindholt/mindholt-pdf .');
for(const f of ['public/fonts/OFL-LiberationSans.txt','public/fonts/OFL-NotoNaskhArabic.txt'])copy(f,f.split('/').at(-1));
for(const sub of ['pdfjs-viewer','pdfjs-annotation-viewer','web']){
 const base=join(root,'public',sub);if(!existsSync(base))continue;
 for(const f of readdirSync(base,{recursive:true})){if(!/(^|[/\\])LICENSE[^/\\]*$/i.test(f))continue;const src=join(base,f);if(existsSync(src))copy(relative(root,src),`pdfjs/${sub}/${f.replaceAll('\\','/')}`)}
}
copy('public/pdfjs-viewer/wasm/LICENSE_PDFJS_OPENJPEG','PDFJS-APACHE-2.0.txt');
copy('public/coherentpdf.browser.min.js','coherentpdf.browser.min.js');
copy('public/pdfjs-viewer/pdfcraft_signature_scanner.mjs','pdfcraft_signature_scanner.mjs');
const converter=join(root,'node_modules/@matbee/libreoffice-converter');
if(existsSync(converter))for(const f of ['package.json','README.md','dist/browser.js','dist/browser.worker.global.js','dist/index.js','wasm/loader.cjs','wasm/soffice.cjs','wasm/soffice.js','wasm/soffice.data.js.metadata','wasm/soffice.worker.cjs','wasm/soffice.worker.js'])copy(relative(root,join(converter,f)),`third-party/libreoffice-converter/${f}`);
const files=[];
function walk(dir='') {for(const entry of readdirSync(join(dest,dir),{withFileTypes:true})){const rel=[dir,entry.name].filter(Boolean).join('/');if(entry.isDirectory())walk(rel);else if(!['THIRD_PARTY.txt','.mpl-version.json'].includes(rel))files.push(rel)}}walk();
const manifest=files.sort().map(path=>{const data=readFileSync(join(dest,path));return `${createHash('sha256').update(data).digest('hex')}  ${path}`}).join('\n')+'\n';
writeFileSync(join(dest,'THIRD_PARTY.txt'),`MindHolt PDF · shipped license and notice files\n\nScoped notice collection for selected browser-shipped and runtime components. Not a complete transitive dependency audit; see the source package manifest and lockfile.\n\n- Next.js 15: MIT.\n- PDF.js 4.8.69 and legacy PDF.js 2.16.105: Apache-2.0; upstream Mozilla project.\n- pdf-lib 1.17.1: MIT.\n- @matbee/libreoffice-converter 2.6.0: MPL-2.0; distributed browser JavaScript and package source files are included below. See MPL-2.0-Notice.txt; full license at https://www.mozilla.org/en-US/MPL/2.0/ .\n- Tesseract.js 6.0.1: Apache-2.0.\n- jsPDF 4.2.1, html2canvas 1.4.1: MIT.\n- JSZip 3.10.1: MIT OR GPL-3.0-or-later; this application selects the MIT option.\n- CoherentPDF browser bundle: AGPL-3.0; Copyright Coherent Graphics Ltd and BentoPDF. Its upstream is https://github.com/coherentgraphics/coherentpdf.js; upstream states that network users must receive corresponding application source: https://www.coherentpdf.com/licensing.html .\n- PDFCraft modified PDF.js signature scanner: AGPL-3.0; bundled source module is included below.\n- Liberation Sans and Noto Naskh Arabic bundled fonts: SIL OFL 1.1.\n\nEvery listed file below is included with its SHA-256 digest. MindHolt PDF's complete corresponding source is publicly available at https://github.com/mindholt/mindholt-pdf ; see LICENSE-STATUS.txt.\n\n${manifest}`);
console.log(`Prepared ${files.length} shipped license/source files in ${target}/licenses.`);

const registry = readFileSync(join(root, 'src/app/[locale]/licenses/registry.ts'), 'utf8');
for (const [, path] of registry.matchAll(/path:'(\/licenses\/[^']+)'/g)) {
  if (!existsSync(join(dest, path.replace(/^\/licenses\//, '')))) {
    throw new Error(`License registry points to a missing file: ${path}`);
  }
}
