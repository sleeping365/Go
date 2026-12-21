let audioContext: AudioContext | null = null

function context() {
  if (!audioContext) audioContext = new AudioContext()
  if (audioContext.state === 'suspended') void audioContext.resume()
  return audioContext
}

export function playStoneSound(captured = 0) {
  const audio = context()
  const now = audio.currentTime
  const frequencies = captured > 0 ? [180, 260, 360] : [155, 112]

  frequencies.forEach((frequency, index) => {
    const oscillator = audio.createOscillator()
    const gain = audio.createGain()
    oscillator.type = captured > 0 ? 'sine' : 'triangle'
    oscillator.frequency.setValueAtTime(frequency, now + index * 0.035)
    gain.gain.setValueAtTime(0.0001, now + index * 0.035)
    gain.gain.exponentialRampToValueAtTime(0.11, now + index * 0.035 + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.035 + 0.13)
    oscillator.connect(gain)
    gain.connect(audio.destination)
    oscillator.start(now + index * 0.035)
    oscillator.stop(now + index * 0.035 + 0.15)
  })
}
