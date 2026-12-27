import {allowed,pathURL} from './engine.mjs?v=3'
async function fetchWithLimit(url,signal,limit){
 const timeout=AbortSignal.timeout(20000)
 const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.any([timeout,signal])})
 if(!r.ok){
 if(r.status===403||r.status===429)throw Error('GitHub is limiting requests. Try again later or use the bundled example.')
 if(r.status===404)throw Error('GitHub could not find this public repository or file.')
 throw Error('GitHub returned '+r.status+'.')
 }
 if(+r.headers.get('content-length')>limit)throw Error('Response too large.')
 const reader=r.body.getReader(),decoder=new TextDecoder()
 let size=0,text=''
 while(true){
 const {done,value}=await reader.read()
 if(done)break
 if((size+=value.length)>limit){await reader.cancel();throw Error('Response too large.')}
 text+=decoder.decode(value,{stream:true})
 }
 return text+decoder.decode()
}
export async function openRepo(repo,sample,signal,log){
 let rev,tree,description='',cache=new Map(),truncated=false
 if(sample){
 const snapshot=await (await fetch('./sample.json',{signal})).json()
 rev=snapshot.rev;description=snapshot.description
 cache=new Map(Object.entries(snapshot.files))
 tree=Object.keys(snapshot.files).map(path=>({type:'blob',path,size:cache.get(path).length}))
 log('Snapshot','OfferLens · '+rev.slice(0,7))
 }else{
 const api='https://api.github.com/repos/'+repo
 log('Connect','Reading public repository metadata')
 const meta=JSON.parse(await fetchWithLimit(api,signal,1000000))
 description=meta.description||''
 const head=JSON.parse(await fetchWithLimit(api+'/commits?per_page=1',signal,2000000))
 rev=head[0]?.sha
 if(!/^[a-f0-9]{40}$/.test(rev))throw Error('No default-branch commit found.')
 log('Index',meta.default_branch+' · '+rev.slice(0,7))
 const result=JSON.parse(await fetchWithLimit(api+'/git/trees/'+rev+'?recursive=1',signal,20000000))
 tree=result.tree;truncated=!!result.truncated
 }
 const blobs=tree.filter(f=>f.type==='blob'&&f.mode!=='120000')
 const eligible=blobs.filter(f=>allowed(f.path)&&f.size<=180000)
 const paths=eligible.slice(0,12000).map(f=>f.path)
 truncated=truncated||eligible.length>paths.length
 if(!paths.length)throw Error('No supported source or documentation under 180 KB was found.')
 const read=async(path,signal)=>{
 if(!paths.includes(path))throw Error('Outside the index.')
 if(cache.has(path))return cache.get(path)
 let body
 try{body=await fetchWithLimit('https://raw.githubusercontent.com/'+repo+'/'+rev+'/'+pathURL(path),signal,180000)}
 catch(e){
 if(signal.aborted)throw e
 const f=eligible.find(t=>t.path===path)
 const blob=JSON.parse(await fetchWithLimit('https://api.github.com/repos/'+repo+'/git/blobs/'+f.sha,signal,350000))
 if(blob.encoding!=='base64')throw e
 body=new TextDecoder().decode(Uint8Array.from(atob(blob.content),x=>x.charCodeAt(0)))
 }
 if(cache.size>48)cache.delete(cache.keys().next().value)
 cache.set(path,body)
 return body
 }
 return {repo,rev,description,paths,read,truncated,total:blobs.length,sample}
}
