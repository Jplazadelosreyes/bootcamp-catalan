import { ref, onUnmounted } from 'vue'

export function useRecorder() {
  const supported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'

  const isRecording = ref(false)
  const audioUrl = ref(null)
  const error = ref(null)
  const durationSec = ref(0)

  let mediaRecorder = null
  let stream = null
  let chunks = []
  let timer = null

  function cleanupStream() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop())
      stream = null
    }
  }

  function clearRecording() {
    if (audioUrl.value) {
      URL.revokeObjectURL(audioUrl.value)
      audioUrl.value = null
    }
    durationSec.value = 0
    error.value = null
  }

  async function startRecording() {
    if (!supported) {
      error.value = 'Tu navegador no permite grabación local de audio.'
      return
    }
    error.value = null
    clearRecording()

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      chunks = []
      mediaRecorder = new MediaRecorder(stream)
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data)
      }
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' })
        audioUrl.value = URL.createObjectURL(blob)
        cleanupStream()
        isRecording.value = false
      }
      mediaRecorder.start()
      isRecording.value = true
      const started = Date.now()
      timer = setInterval(() => {
        durationSec.value = Math.round((Date.now() - started) / 100) / 10
      }, 100)
    } catch {
      error.value = 'No se pudo acceder al micrófono. Comprueba el permiso del navegador.'
      cleanupStream()
      isRecording.value = false
    }
  }

  function stopRecording() {
    if (mediaRecorder && isRecording.value) {
      mediaRecorder.stop()
    }
  }

  onUnmounted(() => {
    if (isRecording.value) stopRecording()
    cleanupStream()
    if (audioUrl.value) URL.revokeObjectURL(audioUrl.value)
  })

  return {
    supported,
    isRecording,
    audioUrl,
    error,
    durationSec,
    startRecording,
    stopRecording,
    clearRecording,
  }
}
