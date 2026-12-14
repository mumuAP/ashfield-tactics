export function createChimes() {
  let audio
  let muted=false
  function unlock() {
    if(muted || !window.AudioContext) return
    try {
      audio??=new AudioContext()
      if(audio.state==="suspended") audio.resume().catch(()=>{})
    } catch { muted=true }
  }
  function play(cue) {
    if(!audio || muted) return
    const notes={
      step:[185,247],pick:[523],hit:[146,73],miss:[270,225],
      restore:[392,523,659],victory:[392,494,587,784],loss:[294,247,196,147]
    }[cue]
    notes.forEach((pitch,i)=>{
      const at=audio.currentTime+i*(notes.length>2?0.115:0.055)
      const source=audio.createOscillator()
      source.type=cue==="hit"?"triangle":"sine"
      source.frequency.setValueAtTime(pitch,at)
      source.frequency.exponentialRampToValueAtTime(pitch*(cue==="hit"?0.3:1.01),at+0.16)
      const gain=audio.createGain()
      gain.gain.setValueAtTime(0.0001,at)
      gain.gain.exponentialRampToValueAtTime(0.075,at+0.009)
      gain.gain.exponentialRampToValueAtTime(0.0001,at+0.19)
      source.connect(gain).connect(audio.destination)
      source.start(at)
      source.stop(at+0.21)
    })
  }
  return {unlock,play,toggle(){
    muted=!muted
    if(!muted) {unlock();play("pick")}
    return muted
  }}
}
