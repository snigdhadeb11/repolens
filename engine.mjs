// Labels are examples of tasks, not prewritten repository answers.
export const intents={
 tour:['describe the purpose and main features','give me an overview of the architecture','explain this codebase to a new contributor','what does this repo do and how is it structured','where should i start reading the main entry point','walk me through the app and tech stack'],
 setup:['how can i use this','how do i install run build and deploy locally','what dependencies packages and scripts are needed','getting started setup quickstart commands','how can i start the development server'],
 tests:['how do i test the project and what is covered','find unit tests assertions fixtures and spec files','which edge cases have test coverage','test suite regression checks'],
 improve:['how could i make this better','suggest useful improvements and refactoring ideas','how can i improve maintainability and code quality','what should i change first and why','review this project and recommend fixes','improvements to documentation and testing'],
 trace:['how does this function work','find the implementation of a feature','trace the data flow through the code','where is the logic calculated and stored','show me the source for this behaviour','how does the app calculate a balance','find a specific calculation or symbol']
}
export const base=p=>p.split('/').pop()
export const doc=p=>/^(readme|contributing|getting.started|install)(\.|$)/i.test(base(p))
export const config=p=>/^(package\.json|pyproject\.toml|requirements[^/]*\.txt|cargo\.toml|go\.mod|pom\.xml|gemfile|composer\.json|makefile|build\.gradle|dockerfile|pubspec\.yaml)$/i.test(base(p))
export const test=p=>/(^|[._\/-])(tests?|specs?|__tests__)([._\/-]|$)|Test\.java$/.test(p)
export const source=p=>/\.(m?[jt]sx?|cjs|cts|vue|svelte|go|py|rs|java|kt|swift|rb|php|c|cc|cpp|h|cs|html?|dart|scala|ex|lua|sh|sql|ipynb)$/i.test(p)
export function allowed(p){
 return p.length<240&&!/(^|\/)(node_modules|dist|coverage|build|vendor|out|target|generated|__pycache__|\.git)(\/|$)|\.min\.|\.bundle\.|(^|\/)(\.env|credentials|secrets?)(\.|$)|[\x00-\x1f]|(^|\/)\.{1,2}(\/|$)/i.test(p)&&(source(p)||doc(p)||config(p)||/\.(md|rst|css|scss|ya?ml|toml)$/i.test(p))
}
export function parseRepo(input){
 let name=input.trim().replace(/^https?:\/\/(www\.)?github\.com\//i,'').split(/[?#]/)[0].replace(/\/+$/,'').replace(/\.git$/,'')
 if(!/^[a-zA-Z0-9-]{1,39}\/[\w.-]{1,100}$/.test(name)||/^\.{1,2}$/.test(base(name)))throw Error('Use a public repository root such as owner/project or https://github.com/owner/project.')
 return name
}
const stop=new Set('a an and at are as by can do does for from have how i in is it me my of on or repo repository should show tell that the this to what where which with you about please explain code file files project its'.split(' '))
export function tokens(s){return [...new Set(s.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>1&&!stop.has(w)).map(w=>w.replace(/(ing|ed|s)$/,'')||w))]}
// Nearest-centroid classifier fitted from the task examples at startup.
function fit(){
 const docs=Object.values(intents).flat().map(tokens),df=new Map()
 for(const d of docs)for(const w of d)df.set(w,(df.get(w)||0)+1)
 const weight=w=>1+Math.log((docs.length+1)/(1+(df.get(w)||0)))
 const centroids=Object.entries(intents).map(([label,examples])=>{
 const v=new Map()
 for(const e of examples)for(const w of tokens(e))v.set(w,(v.get(w)||0)+weight(w))
 const norm=Math.hypot(...v.values())
 return {label,v,norm}
 })
 return q=>{
 const terms=tokens(q)
 const scores=centroids.map(({label,v,norm})=>[label,terms.reduce((n,w)=>n+weight(w)*(v.get(w)||0),0)/norm]).sort((a,b)=>b[1]-a[1])
 return !terms.length?'tour':scores[0][1]?scores[0][0]:'trace'
 }
}
export const classify=fit()
export function rank(paths,q,task,previous=[]){
 const words=tokens(q)
 return paths.map(p=>{
 const name=base(p),depth=p.split('/').length
 let n=10-depth*1.5
 if(doc(p))n+=task==='tour'||task==='setup'?32:task==='trace'?0:12
 if(config(p))n+=task==='setup'?40:task==='trace'?2:20
 if(test(p))n+=task==='tests'?39:task==='improve'?12:-8
 if(source(p)&&!test(p))n+=task==='setup'?4:15
 if(/^(main|index|app|cli|server|lib|model|routes?|engine|__init__)\./i.test(name))n+=9
 if(/^(src|app|lib)\//.test(p))n+=5
 if(/(^|\/)(examples?|fixtures?|samples?|docs|demo)\//i.test(p))n-=8
 if(previous.includes(p))n+=6
 if(q.toLowerCase().includes(name.toLowerCase()))n+=100
 for(const w of tokens(p))if(words.includes(w))n+=17
 return {p,n}
 }).sort((a,b)=>b.n-a.n||a.p.localeCompare(b.p)).map(x=>x.p)
}
export function links(path,body,paths){
 const hits=new Set()
 const dir=path.split('/').slice(0,-1)
 const re=/(?:from\s*|require\s*\(\s*|import\s*(?:\(\s*)?|src\s*=\s*)["']([^"'\n]+)["']|^\s*(?:from|import)\s+([\w.]+)/gm
 for(const m of body.matchAll(re)){
 const parts=m[2]?m[2].split('.'):[...(m[1].startsWith('/')?[]:dir),...m[1].split('/')]
 const out=[]
 for(const x of parts){if(x==='..')out.pop();else if(x&&x!=='.')out.push(x)}
 const target=out.join('/')
 if(!target)continue
 const p=paths.find(p=>p===target||p.replace(/\.[^.\/]+$/,'').replace(/\/index$/,'')===target)
 if(p&&p!==path)hits.add(p)
 if(hits.size>=12)break
 }
 return [...hits]
}
const patterns={
 tour:/^# |^.{0,15}(?:export |class |def |function |import )|<title>|^\s*"description"/i,
 setup:/npm |pnpm |yarn |pip |cargo |python |node |install|build|start|scripts|dependencies|run /i,
 tests:/assert|\bit\(|describe\(|expect\(|test\(|pytest|test_|npm test/i,
 improve:/todo\b|fixme\b|\bskip\(|console\.log|except:|catch\s*\{|function |def /i,
 trace:/function |def |return |=>|class |const |import /i
}
export function excerpt(path,body,q,task){
 const lines=body.split(/\r?\n/),terms=tokens(q),lower=q.toLowerCase()
 let best=-1,index=0
 for(let i=0;i<lines.length;i++){
 const line=lines[i].slice(0,600)
 if(!line.trim())continue
 const words=tokens(line)
 let points=words.filter(w=>terms.includes(w)).length*4+(patterns[task].test(line)?2:0)
 if(line.length>280)points-=6
 if(task==='trace'&&points>=4&&source(path)&&!test(path)){
  if(/\w+\s*[:=]\s*[\w.]+\s*[-+*/]\s*[\w.]+/.test(line))points+=9
  if(/(^|\s)(function|def|fn|func|class)\s+|=>|return\s/.test(line))points+=9
  else if(/[^=!<>]=[^=>]/.test(line))points+=3
 }
 if(task==='tests'&&test(path))points+=8
 if(task==='setup'&&(doc(path)||config(path)))points+=5
 if(task==='tour'&&/^# /.test(line))points+=5
 if(lower.includes(base(path).toLowerCase()))points+=2
 if(points>best){best=points;index=i}
 }
 let start=Math.max(0,index-2)
 if(task==='trace'&&source(path)){
 for(let i=index;i>=Math.max(0,index-7);i--)if(/^\s*(?:export\s+)?(?:async\s+)?(?:function|def|fn|func|class)\s+/.test(lines[i])){start=i;break}
 }
 const end=Math.min(lines.length,index+7)
 const snippet=lines.slice(start,end).map(l=>l.slice(0,240)).join('\n')
 const symbols=[...body.matchAll(/(?:function\s+|(?:async\s+)?def\s+|class\s+|fn\s+|func\s+|(?:const|let)\s+)([\w$]{2,60})/g)].slice(0,6).map(m=>m[1])
 return {path,start:start+1,end,snippet,line:index+1,best,symbols,lines:lines.length}
}
export const pathURL=p=>p.split('/').map(encodeURIComponent).join('/')
export const cite=(repo,rev,x)=>'https://github.com/'+repo+'/blob/'+rev+'/'+pathURL(x.path)+'#L'+x.start+'-L'+x.end
export function recommendations(paths,files){
 const list=[]
 const largest=files.filter(x=>source(x.path)&&!test(x.path)).sort((a,b)=>b.lines-a.lines)[0]
 if(!paths.some(p=>/^readme(\.|$)/i.test(p)))list.push('Add a root README with one working example. No root README was found in the indexed paths.')
 if(!paths.some(test))list.push('Add a regression test for '+(largest?.symbols[0]||largest?.path||'the main workflow')+'. No conventional test path appeared in the index. Inline tests may still exist.')
 const todo=files.find(x=>/\b(TODO|FIXME)\b/i.test(x.snippet))
 if(todo)list.push('Review the unfinished work marked in '+todo.path+' near line '+todo.line+' and turn it into a testable issue.')
 if(largest?.lines>240)list.push('Review '+largest.path+' ('+largest.lines+' lines) for independent responsibilities. Extract one unit only if you can test it separately.')
 if(!paths.some(p=>p.startsWith('.github/workflows/'))&&paths.some(test))list.push('Consider running '+paths.find(test)+' in CI on pull requests. No GitHub Actions workflow appeared in this index. Check for other CI first.')
 if(largest)list.push('Add or verify a boundary case for '+(largest.symbols[0]||largest.path)+' in '+largest.path+'. Compare an empty input with a typical input and document the expected result.')
 if(!list.length)list.push('Document a minimal working example and its expected output next to the entry point.')
 return list.slice(0,3)
}
export async function investigate({paths,read,q,prior=[],log=()=>{},choose,signal}){
 let task=classify(q)
 const queue=rank(paths,q,task,prior)
 log('Plan',task+' · '+paths.length+' eligible paths')
 const seen=new Set(),files=[],edges=[],errors=[]
 async function inspect(p,why){
 if(!p||seen.has(p)||seen.size>=9)return
 seen.add(p)
 log(why,p)
 try{
 const body=await read(p)
 if(signal?.aborted)throw Error('Stopped')
 if(!body.trim()||body.includes('\0'))throw Error('Empty or binary')
 const x=excerpt(p,body,q,task);files.push(x)
 for(const t of links(p,body,paths))edges.push([p,t])
 }catch(e){if(signal?.aborted)throw e;errors.push(p);log('Skip',p+' · '+e.message.slice(0,90))}
 }
 for(const p of queue.slice(0,3))await inspect(p,'Read')
 const options=[...new Set([...edges.map(e=>e[1]),...queue.slice(3,12)])].filter(p=>!seen.has(p)).slice(0,8)
 if(choose&&options.length){
 const p=await choose(options,files)
 if(options.includes(p))await inspect(p,'AI selection')
 }
 while(files.length<6&&seen.size<Math.min(9,queue.length)){
 const link=edges.find(e=>!seen.has(e[1]))
 const p=link?.[1]||queue.find(p=>!seen.has(p))
 if(!p)break
 await inspect(p,link?'Follow import':'Search')
 }
 if(!files.length)throw Error('No source could be read. Check GitHub availability or try the bundled example.')
 const score=x=>x.best+(task==='trace'&&x.best>=4&&equations(x).length?9:0)+(task==='tour'&&source(x.path)?5:0)
 files.sort((a,b)=>score(b)-score(a))
 log('Review',files.length+' excerpts · '+edges.length+' local links')
 return {task,files,edges,errors,tips:recommendations(paths,files)}
}

// Render only simple arithmetic found verbatim in the selected source.
// Expressions are parsed as text, never evaluated.
export function equations(f){
 if(!source(f.path)||test(f.path))return []
 const results=[]
 const atom='(?:[a-zA-Z_$][\\w.$]*|\\d+(?:\\.\\d+)?)'
 const rule=new RegExp('(?:^|[,{;]\\s*)(?:(?:let|const|var)\\s+)?([a-zA-Z_$][\\w.$]*)\\s*(?:=|:)\\s*('+atom+'(?:\\s*[-+*/]\\s*'+atom+')+)(?=\\s*[,};]|\\s*$)','g')
 f.snippet.split('\n').forEach((raw,index)=>{
 const s=raw.trim()
 if(/^(?:#|\/\/|\*)/.test(s))return
 for(const m of s.matchAll(rule)){
 const expression=m[2].replace(/([+*\/-])/g,' $1 ').replace(/\s+/g,' ')
 if(!/[a-zA-Z]/.test(expression)||expression.includes('/ /'))continue
 results.push({key:m[1],expression,line:f.start+index})
 }
 })
 return results
}
export function describe(f,edges){
 const items=[]
 const math=equations(f)
 const inputs=edges.filter(([a])=>a===f.path).map(e=>e[1])
 if(inputs.length)items.push('References '+inputs.slice(0,4).join(', ')+'.')
 const lines=f.snippet.split('\n')
 const fn=lines.find(l=>/^\s*(?:export\s+)?(?:async\s+)?(?:def|fn|function|func|class)\s+/.test(l))
 if(fn)items.push('Declaration · '+fn.trim().split('{')[0].slice(0,140))
 if(math.length){
 for(const m of math.slice(-4))items.push('L'+m.line+' · '+m.key+' = '+m.expression)
 }else if(test(f.path)){
 const checks=lines.filter(l=>/assert|\bexpect\(|\btest\(|\bit\(/.test(l))
 if(checks.length)items.push('Test excerpt · '+checks[0].trim().slice(0,160))
 }else if(doc(f.path)||/\.md$/i.test(f.path)){
 const sentence=lines.find(l=>/^[a-zA-Z]/.test(l)&&l.length>30)
 if(sentence)items.push(sentence.slice(0,240))
 }else{
 const focus=lines[f.line-f.start]?.trim()
 if(focus&&!fn?.includes(focus))items.push('L'+f.line+' · '+focus.slice(0,170))
 }
 return items.join('\n')||'Start at line '+f.line+' in the linked excerpt.'
}
