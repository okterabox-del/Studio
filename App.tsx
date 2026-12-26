import {useEffect,useRef,useState,PointerEvent} from 'react'
const W=900,H=1200
const boxes=[[0,0,W,H],[279,100,342,326],[279,438,342,326],[279,776,342,326]]
const names=['Background','Photo 1','Photo 2','Photo 3']
const tones=['#3f6f8c','#c9774f','#62a0ad','#8d8a86']
type Pic={img:ImageBitmap,x:number,y:number}|null

function paint(c:HTMLCanvasElement,pics:Pic[],s:number,border:string){
  c.width=W*s;c.height=H*s
  const g=c.getContext('2d')!;g.scale(s,s);g.imageSmoothingQuality='high'
  boxes.forEach(([x,y,w,h],i)=>{
    if(i){g.save();g.shadowColor='#0006';g.shadowBlur=16*s;g.shadowOffsetY=6*s;g.fillStyle=border;g.fillRect(x-14,y-14,w+28,h+28);g.restore()}
    const p=pics[i]
    if(!p){g.fillStyle=tones[i];g.fillRect(x,y,w,h);return}
    const k=Math.max(w/p.img.width,h/p.img.height),sw=w/k,sh=h/k
    g.drawImage(p.img,(p.img.width-sw)*p.x,(p.img.height-sh)*p.y,sw,sh,x,y,w,h)
  })
}

export default function App(){
  const ref=useRef<HTMLCanvasElement>(null),drag=useRef<{i:number,x:number,y:number}|null>(null)
  const [pics,setPics]=useState<Pic[]>([null,null,null,null]),[msg,setMsg]=useState(''),[border,setBorder]=useState('#0c2533')
  useEffect(()=>paint(ref.current!,pics,2,border),[pics,border])
  const replace=async(i:number,f?:File)=>{if(!f)return
    try{const img=await createImageBitmap(f);setPics(a=>a.map((p,n)=>n===i?{img,x:.5,y:.5}:p));setMsg('')}
    catch{setMsg('That image could not be read. Try a JPG, PNG or WEBP.')}}
  const point=(e:PointerEvent)=>{const r=ref.current!.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
  const down=(e:PointerEvent)=>{const {x,y}=point(e)
    let i=boxes.length-1;while(i>0){const [bx,by,w,h]=boxes[i];if(x>=bx&&x<=bx+w&&y>=by&&y<=by+h)break;i--}
    drag.current={i,x,y};ref.current!.setPointerCapture(e.pointerId)}
  const move=(e:PointerEvent)=>{const d=drag.current;if(!d||!pics[d.i])return
    const {x,y}=point(e),p=pics[d.i]!,[,,w,h]=boxes[d.i],k=Math.max(w/p.img.width,h/p.img.height)
    const ex=p.img.width*k-w,ey=p.img.height*k-h,cl=(v:number)=>Math.min(1,Math.max(0,v))
    const next={img:p.img,x:ex>0?cl(p.x-(x-d.x)/ex):p.x,y:ey>0?cl(p.y-(y-d.y)/ey):p.y}
    drag.current={i:d.i,x,y};setPics(a=>a.map((q,n)=>n===d.i?next:q))}
  const download=(type:'png'|'jpeg')=>{const c=document.createElement('canvas');paint(c,pics,3,border)
    c.toBlob(async data=>{if(!data)return setMsg('Export failed. Try again.')
      const filename='collage.'+(type==='png'?'png':'jpg')
      try{const dl=await (window as any).claude?.use('downloads')
        if(dl)await dl.save({filename,data})
        else Object.assign(document.createElement('a'),{href:URL.createObjectURL(data),download:filename}).click()
      }catch{setMsg('Download cancelled or failed.')}},'image/'+type,.98)}
  return <main className="min-h-dvh flex flex-col items-center gap-3 p-3">
    <b>Collage Studio</b>
    <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={()=>drag.current=null} onPointerCancel={()=>drag.current=null}
      style={{width:'min(100%, 52.5dvh)',aspectRatio:'3/4',touchAction:'none',cursor:'move'}}/>
    <div className="flex flex-wrap justify-center gap-2">
      {names.map((n,i)=><label key={n} className="btn">Replace {n.toLowerCase()}<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{replace(i,e.target.files?.[0]);e.target.value=''}}/></label>)}
    </div>
    <label className="flex items-center gap-2">Border color<input type="color" value={border} onChange={e=>setBorder(e.target.value)}/></label>
    <div className="flex gap-2"><button className="hot" onClick={()=>download('png')}>Download PNG</button><button className="hot" onClick={()=>download('jpeg')}>Download JPEG</button></div>
    <p role="status">{msg}</p>
  </main>
}
