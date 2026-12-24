const palettes={
  original:['#ffffff','#000000'],gray:['#e4e6e8','#21262b'],
  charcoal:['#262c31','#ebe9dd'],black:['#000000','#eeeeee']
}
const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
function blend(x,y,t){
 const b=rgb(y)
 return '#'+rgb(x).map((c,i)=>Math.round(c*(1-t)+b[i]*t).toString(16).padStart(2,'0')).join('')
}
const lum=s=>rgb(s).reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v/255)**2.2,0)
export function palette(theme){
 return palettes[theme.name]??[theme.paper,theme.ink]
}
export function applyColors(theme,reader){
 const [paper,ink]=palette(theme)
 const dark=lum(paper)<.27
 const low=(Math.max(lum(paper),lum(ink))+.05)/(Math.min(lum(paper),lum(ink))+.05)<3
 const fg=low?(dark?'#ffffff':'#121212'):ink
 const color=f=>blend(paper,fg,f)
 const root=document.documentElement
 root.dataset.palette=theme.name
 root.dataset.dark=dark?'yes':'no'
 const orig=theme.name==='original'
 const accent=dark?'#70BCE8':'#216b98'
 const vars={paper,foreground:color(.93),ui:color(.03),quiet:color(.72),border:color(.17),hover:color(.10),well:color(.065),
   backdrop:dark?blend(paper,'#000000',.43):color(.13),accent,activeBg:blend(paper,accent,.17),
   highlight:dark?'#80bcff':'#2373d5',needle:dark?'#ffc55d':'#0060c6',
   brass:dark?'#f3d09a':'#865722',tag:dark?'#433927':'#f5ead6'}
 for(const [name,value] of Object.entries(vars))root.style.setProperty('--'+name,value)
 local.title(orig?'#ffffff':vars.ui,orig?'#243247':vars.foreground)
 document.getElementById('contrast').hidden=!low
 document.getElementById('customColors').hidden=theme.name!=='custom'
 for(const b of document.querySelectorAll('[data-theme]'))b.setAttribute('aria-pressed',b.dataset.theme===theme.name)
 reader.theme=theme
 reader.paint()
}
// Apply a luminance lookup to a copy. Retain identified photo regions in source RGB.
export function colored(source,theme,photos,view){
 if(!theme||theme.name==='original')return source
 const canvas=document.createElement('canvas')
 const w=canvas.width=source.width,h=canvas.height=source.height
 const image=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h)
 const out=image.data,[bg,fg]=palette(theme).map(rgb)
 const rgbMap=new Uint8ClampedArray(256*3)
 for(let v=0;v<256;v++)for(let i=0;i<3;i++)rgbMap[v*3+i]=fg[i]+(bg[i]-fg[i])*v/255
 for(let k=0;k<out.length;k+=4){
   const i=((54*out[k]+183*out[k+1]+19*out[k+2])>>8)*3
   out[k]=rgbMap[i];out[k+1]=rgbMap[i+1];out[k+2]=rgbMap[i+2]
 }
 const ctx=canvas.getContext('2d')
 ctx.putImageData(image,0,0)
 for(const [x,y,r,b] of photos||[]){
   const sx=w*view.scale/view.width,sy=h*view.scale/view.height
   const box=[Math.round(x*sx),Math.round(y*sy),Math.round((r-x)*sx),Math.round((b-y)*sy)]
   ctx.drawImage(source,...box,...box)
 }
 return canvas
}

