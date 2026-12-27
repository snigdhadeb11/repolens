import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseRepo,investigate,allowed,links,classify,cite} from './engine.mjs'
const {files,rev}=JSON.parse(readFileSync(new URL('sample.json',import.meta.url)))
const paths=Object.keys(files).filter(allowed)
assert.equal(parseRepo('https://github.com/test/demo.git/'),'test/demo')
for(const bad of ['user/repo/blob/main','../project','https://evil.example/repo','x/..','org/repo@foo'])assert.throws(()=>parseRepo(bad))
for(const p of ['.env','file.min.js','node_modules/thing/main.js','dist/out.js','credentials.yml','file.jpg'])assert(!allowed(p))
assert.deepEqual(links('src/test.js',"import {x} from '../model.js'",paths),['model.js'])
for(const [question,expected] of [['Explain the architecture','tour'],['How do I run locally?','setup'],['What do the tests cover?','tests'],['Suggest improvements','improve'],['How does the app calculate the first year balance?','trace']])assert.equal(classify(question),expected)
const args={paths,read:async p=>files[p],q:'How does the app calculate the first year balance?'}
const r=await investigate(args)
assert(r.files.length<=6)
assert(r.files.some(x=>x.path==='model.js'))
for(const f of r.files){
 assert.equal(f.snippet,files[f.path].split(/\r?\n/).slice(f.start-1,f.end).map(x=>x.slice(0,240)).join('\n'))
 assert(cite('a/b',rev,f).includes(rev))
}
let calls=[]
const r2=await investigate({...args,choose:async()=>'/etc/passwd',read:async p=>{calls.push(p);if(calls.length===1)throw Error('test unavailable');return files[p]}})
assert(!calls.includes('/etc/passwd'));assert.equal(r2.errors.length,1);assert(calls.length<=9)
console.log('Passed: repo parsing, path filters, import following, task routing, line references, read limits, selection bounds and file recovery.')
