// Files are passed by the picker. All decoded buffers stay inside this worker
// and the viewer tab. No request path contains a file name from the picker.
import {loadPyodide} from './runtime/pyodide.mjs'
let readPacket
const reader=new FileReaderSync()
async function download(path){
  const res=await fetch(path,{credentials:'omit'})
  if(!res.ok)throw Error('Viewer dependency '+res.status)
  return res.arrayBuffer()
}
async function start(files){
  const status=step=>postMessage({step})
  status('runtime')
  const [py,wasm,source]=await Promise.all([
    loadPyodide({indexURL:new URL('runtime/',self.location).href,packages:['numpy','pillow']}),
    download('../save-reader.wasm').then(bytes=>WebAssembly.instantiate(bytes)),
    download('reader.zip')
  ])
  const codec=wasm.instance.exports
  self.sizeLocal=ext=>files[ext].size
  self.readLocal=(ext,offset,count)=>{
    if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(count)||count>67108864||
       offset<0||count<0||offset+count>files[ext].size)throw Error('File range')
    return new Uint8Array(reader.readAsArrayBuffer(files[ext].slice(offset,offset+count)))
  }
  self.decompressLocal=(buf,size)=>{
    const view=buf.getBuffer('u8')
    try{
      const n=view.data.byteLength
      if(n>131072||size>65536)throw Error('Block size')
      new Uint8Array(codec.memory.buffer,codec.input(),n).set(view.data)
      if(codec.decode(n,size)!==size)throw Error('Unsupported compressed block')
      return new Uint8Array(codec.memory.buffer,codec.output(),size)
    }finally{view.release()}
  }
  status('index')
  py.unpackArchive(source,'zip',{extractDir:'/app/viewer/src'})
  py.runPython("import sys\nsys.path.insert(0,'/app/viewer/src')\nimport viewer\nviewer.game.toc() and None")
  readPacket=py.globals.get('viewer').packet
  status('light')
}
self.onmessage=async({data:{id,path,files}})=>{
  try{
    if(files){
      await start(files)
      postMessage({id})
      return
    }
    const result=readPacket(path)
    try{
      const view=result.getBuffer('u8')
      try{
        const bytes=view.data.slice().buffer
        postMessage({id,bytes},[bytes])
      }finally{view.release()}
    }finally{result.destroy()}
  }catch(err){
    console.error(String(err))
    postMessage({id,error:true})
  }
}
