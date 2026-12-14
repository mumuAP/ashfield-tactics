const cues = {
  step:[185,247], pick:[523], hit:[146,73], miss:[270,225],
  restore:[392,523,659], victory:[392,494,587,784], loss:[294,247,196,147]
}

export function createChimes() {
  let context
  let muted = false
  const voices = new Set()

  function unlock() {
    if (muted || !window.AudioContext) return
    try {
      context ??= new AudioContext()
      if (context.state === "suspended") context.resume().catch(() => {})
    } catch {
      // A blocked audio device must not prevent a keyboard or pointer order.
      context = null
    }
  }

  function note(at,pitch,impact) {
    const tone = context.createOscillator()
    const envelope = context.createGain()
    tone.type = impact ? "triangle" : "sine"
    tone.frequency.setValueAtTime(pitch,at)
    tone.frequency.exponentialRampToValueAtTime(pitch*(impact ? 0.3 : 1.01),at+0.16)
    envelope.gain.setValueAtTime(0.0001,at)
    envelope.gain.exponentialRampToValueAtTime(0.075,at+0.009)
    envelope.gain.exponentialRampToValueAtTime(0.0001,at+0.19)
    tone.connect(envelope).connect(context.destination)
    voices.add(tone)
    tone.onended = () => {
      voices.delete(tone)
      tone.disconnect()
      envelope.disconnect()
    }
    tone.start(at)
    tone.stop(at+0.21)
  }

  function play(cue) {
    const notes = cues[cue]
    if (muted || !context || context.state === "closed" || !notes) return
    const beat = notes.length > 2 ? 0.115 : 0.055
    const start = context.currentTime
    notes.forEach((pitch,i) => note(start+i*beat,pitch,cue === "hit"))
  }

  function toggle() {
    muted = !muted
    if (muted) {
      // Stop queued notes as well, even halfway through a victory fanfare.
      for (const tone of voices) tone.stop()
    } else {
      unlock()
      play("pick")
    }
    return muted
  }
  return {unlock,play,toggle}
}
