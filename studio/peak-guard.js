// The click gets the available headroom. Never duck the guide or drums to
// make room for it. Stereo-linked ramps use one render quantum of preview,
// compensated when scheduling the source. No sample clipping or waveshaping.
class PeakGuard extends AudioWorkletProcessor {
  constructor(){
    super()
    const size=globalThis.renderQuantumSize||128
    this.dry=[new Float32Array(size),new Float32Array(size)]
    this.tick=[new Float32Array(size),new Float32Array(size)]
    this.dryGain=this.tickGain=this.prevDry=this.prevTick=1
  }
  process(inputs,outputs){
    const out=outputs[0],size=out[0].length
    let dryPeak=0
    for(const a of inputs[0])for(let i=0;i<size;i++)dryPeak=Math.max(dryPeak,Math.abs(a[i]))
    // Last-resort protection for an already overloaded dry mix (e.g. a
    // custom WAV). Ordinary dry signals are passed at their original level.
    const dry=dryPeak > .99 ? .99/dryPeak : 1
    let tick=1
    for(let ch=0;ch<2;ch++){
      const a=inputs[0][ch]||inputs[0][0],b=inputs[1][ch]||inputs[1][0]
      if(!b)continue
      for(let i=0;i<size;i++){
        const x=a?a[i]*dry:0,y=b[i]
        if(Math.abs(y)<1e-7)continue
        const room=.965-Math.max(0,x*Math.sign(y))
        tick=Math.min(tick,Math.max(0,room)/Math.abs(y))
      }
    }
    // Both ends of each ramp must fit the buffered block, including its
    // loudest sample. The next block constrains the ending gain as well.
    const endD=Math.min(dry,this.prevDry),endT=Math.min(tick,this.prevTick)
    for(let ch=0;ch<2;ch++){
      const a=inputs[0][ch]||inputs[0][0],b=inputs[1][ch]||inputs[1][0]
      const prevD=this.dry[ch],prevT=this.tick[ch]
      for(let i=0;i<size;i++){
        const t=(i+1)/size
        out[ch][i]=prevD[i]*(this.dryGain+(endD-this.dryGain)*t)+prevT[i]*(this.tickGain+(endT-this.tickGain)*t)
        prevD[i]=a?a[i]:0
        prevT[i]=b?b[i]:0
      }
    }
    this.prevDry=dry
    this.prevTick=tick
    this.dryGain=endD
    this.tickGain=endT
    return true
  }
}
registerProcessor('peak-guard',PeakGuard)

