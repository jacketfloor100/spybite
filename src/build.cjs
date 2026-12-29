const fs=require('fs'),vm=require('node:vm');
process.chdir(__dirname);
const lengths=JSON.parse(fs.readFileSync('audio/mix/lengths.json'));
const bank=[...lengths.map((v,i)=>'audio/mix/track'+i),'vox/cuts/original','audio/mix/player'];
const lines=require('./vox/lines.json').map(clip=>({
  ...clip,index:clip.id==='original'?lengths.length:bank.push('vox/cuts/'+clip.id)-1
}));
const bytes=bank.map(path=>fs.readFileSync(path+'.mp3').toString('base64'));
const bundle='const seedTable='+JSON.stringify(require('./online/league.cjs').seeds)+';\nconst lines='+JSON.stringify(lines)+';\nconst audioLength='+JSON.stringify(lengths)+',audioBank='+JSON.stringify(bytes)+';\n'+
  ['world','aim','sprite','regalia','type','fx','models','ui','panels','game','boss','radio','jukebox','owner','coop','club','rage','signals','scene','card','share','input'].map(id=>fs.readFileSync(id+'.js','utf8')).join('\n');
new vm.Script("'use strict';(()=>{"+bundle+"})();");
const page=fs.readFileSync('page.html','utf8')
  .replace('/* SHARE STYLES */',()=>fs.readFileSync('share.css','utf8'))
  .replace('<!-- SHARE -->',()=>fs.readFileSync('share.html','utf8'))
  .replace('<!-- PROJECT LICENSE -->',()=>`<!--\n${fs.readFileSync('../LICENSE','utf8')}\n-->`)
  .replace('/* GAME */',()=>bundle);
fs.mkdirSync('../outputs',{recursive:true});
fs.writeFileSync('../outputs/SpyBite.html',page);
console.log('SpyBite.html',Buffer.byteLength(page),'bytes');
