import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {matchingRows,stateFromURL,readerURL} from '../public/script/reader.mjs';
const read=file=>readFileSync('public/'+file,'utf8');
const data=file=>JSON.parse(read(file));
const meta=data('patch-release.json'), index=data('data/index.json');
const home=read('index.html'), script=read('script/index.html');
test('Release page, installation guide and reader identify the same edition',()=>{
 for(const text of [home,script,read('patch-installation.txt')]){
  assert.ok(text.includes('Fate/hollow ataraxia')&&text.includes(meta.tag));
  assert.doesNotMatch(text,/Sakura no Uta|sakura-no-uta|private UE|\/Users\//i)
 }
 let at=-1;
 for(const part of [meta.downloadUrl,meta.releaseUrl,'Release information','Read online','Installation</p>','Credits</p>','Project Lead</dt><dd>MAO','Translator</dt><dd>GPT-6.3 Astra','Special Thanks</dt><dd>The People']){
  assert.ok(home.indexOf(part)>at,part);at=home.indexOf(part)
 }
 assert.match(meta.sha256,/^[a-f0-9]{64}$/)
 assert.ok(home.includes(meta.patchSha256)&&home.includes(meta.sha256))
 assert.ok(home.includes('patch_lang_english.xp3')&&home.includes('FateFD.exe'))
 assert.equal(readFileSync('public/assets/fuyuki.webp').toString('ascii',8,12),'WEBP')
});
test('Full corpus matches every reader line in order, with Japanese-only ruby',()=>{
 const corpus=data('data/search.json');
 assert.equal(index.scripts,386);assert.equal(index.passages,45126);
 assert.equal(new Set(index.scriptsIndex.map(s=>s.id)).size,index.scripts);
 let n=0,rt=0
 for(const s of index.scriptsIndex){
  assert.ok(index.sections.includes(s.section)&&s.title.trim())
  const {rows}=data('data/scripts/'+s.id+'.json')
  assert.equal(rows.length,s.count)
  for(const [i,{key,en,ja}] of rows.entries()){
   assert.equal(key,String(i+1))
   assert.ok(en.text.trim()&&ja.text.trim())
   assert.deepEqual(Object.keys(en),['text'])
   assert.doesNotMatch(en.text,/[\[\]<>¦ぁ-ヿ一-鿿]/u)
   assert.doesNotMatch(ja.html.replace(/<\/?(?:ruby|rt)>/g,''),/[<>[\]]/u)
   assert.equal(ja.html.replace(/<rt>.*?<\/rt>|<\/?ruby>/g,'').replaceAll('&quot;','"').replaceAll('&#x27;',"'").replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&'),ja.text)
   if(ja.html.includes('<rt>'))rt++;
   assert.deepEqual(corpus[n++],{script:s.id,key,en:en.text,ja:ja.text})
  }
 }
 assert.ok(rt>1000)
 assert.equal(n,index.passages);assert.equal(corpus.length,n)
});
test('Bilingual search and direct links preserve the selected scene and row',()=>{
 const rows=data('data/scripts/fha-001.json').rows
 for(const q of ['afraid of the night','夜が怖い'])assert.equal(matchingRows(rows,q)[0].key,'1')
 const u=readerURL('https://mao-tls.github.io/fate-hollow-ataraxia/script/',{script:'fha-386',line:'3'})
 assert.equal(stateFromURL(u,index.scriptsIndex).script,'fha-386')
 assert.equal(stateFromURL(u,index.scriptsIndex).line,'3')
})

test('Uppercase heading and homepage description',()=>{
 assert.ok(home.includes('<h1 data-long-title id="title">FATE/HOLLOW<br />ATARAXIA</h1>'))
 assert.ok(home.includes('Four days in Fuyuki, over and over again. MAO’s English translation of <em>Fate/hollow ataraxia</em> brings the original PC story, side trips and minigames to Ultimate Edition.'))
 assert.doesNotMatch(home,/breakfast table|clock strikes midnight/)
})

test('FSN names, terminology and recurring lines stay aligned',()=>{
 const lines=data('data/search.json').map(x=>x.en).join('\n')
 assert.doesNotMatch(lines,/Kojirou Sasaki|Gáe Bolg|Caren Ortensia|Artoria|Tohsaka Rin|Emiya Shirou|\b(?:magus|mages)\b|\bhero of justice\b|Bounded Field/)
 for(const phrase of ['Sasaki Kojirou','Caren Hortensia','Hero of Justice','Gae Bolg','I hate it when someone works hard and receives nothing in return.','The vision could not have lasted even a second.','Let me ask you. Are you my nin-nin','You are awake. Can you explain what happened?'])assert.ok(lines.includes(phrase),phrase)
})
