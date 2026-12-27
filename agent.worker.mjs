let model
let loading
const send=data=>self.postMessage(data)
async function load(){
 if(!loading)loading=(async()=>{
 send({step:'Loading Transformers.js…'})
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js')
 env.allowLocalModels=false
 env.backends.onnx.wasm.numThreads=1
 env.backends.onnx.wasm.proxy=false
 model=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{
 device:'wasm',dtype:'q8',progress_callback:p=>{
 if(p.status==='progress'&&p.file?.endsWith('.onnx'))send({step:'Qwen · '+Math.round(p.loaded/1e6)+' MB loaded'+(p.total?' of '+Math.round(p.total/1e6)+' MB':'')})
 if(p.status==='done'&&p.file?.endsWith('.onnx'))send({step:'Preparing local inference…'})
 }
 })
 })()
 await loading
}
self.onmessage=async({data:{id,action,system,prompt}})=>{
 try{
 await load()
 if(action==='load'){send({id,result:'ready'});return}
 const output=await model([{role:'system',content:system},{role:'user',content:prompt}],{
 do_sample:false,max_new_tokens:action==='pick'?6:175,repetition_penalty:1.09,return_full_text:false
 })
 let reply=output[0].generated_text
 if(Array.isArray(reply))reply=reply.at(-1).content
 send({id,result:String(reply).trim()})
 }catch(e){loading=null;send({id,error:String(e.message||e).slice(0,250)})}
}
