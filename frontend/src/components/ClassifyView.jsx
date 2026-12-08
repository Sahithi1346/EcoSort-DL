import { useState, useRef, useEffect } from 'react'
import {
  Camera,
  UploadCloud,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  RotateCcw,
  Cpu,
  Clock,
  Sparkles,
  FileEdit,
  Info,
  X,
} from 'lucide-react'

const DEFAULT_MODEL = 'densenet121'

const SAMPLES = [
  { key: 'cardboard', label: 'Cardboard', img: '/samples/cardboard.jpg' },
  { key: 'glass', label: 'Glass', img: '/samples/glass.jpg' },
  { key: 'metal', label: 'Metal', img: '/samples/metal.jpg' },
  { key: 'paper', label: 'Paper', img: '/samples/paper.jpg' },
  { key: 'plastic', label: 'Plastic', img: '/samples/plastic.jpg' },
  { key: 'trash', label: 'Trash', img: '/samples/food_waste.jpg' },
]

function getBinBadgeStyle(color = '', binType = '') {
  const c = color.toLowerCase()
  const b = binType.toLowerCase()
  if (b.includes('dry') || c.includes('blue') || c === '#1d4ed8') {
    return { cls: 'bg-sky-50 text-sky-900 border-sky-200', label: 'Blue Bin' }
  }
  if (b.includes('wet') || c.includes('green') || c === '#15803d') {
    return { cls: 'bg-emerald-50 text-emerald-950 border-emerald-200', label: 'Green Bin' }
  }
  return { cls: 'bg-amber-50 text-amber-950 border-amber-200', label: 'Inspect First' }
}

export default function ClassifyView({ initialSample, onClearInitialSample }) {
  const [notes, setNotes] = useState('')
  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [selectedSample, setSelectedSample] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [dragActive, setDragActive] = useState(false)

  const [cameraOpen, setCameraOpen] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => { })
    }
  }, [cameraOpen])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
    }
  }, [])

  useEffect(() => {
    if (initialSample) {
      runSamplePrediction(initialSample, DEFAULT_MODEL)
      onClearInitialSample?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSample])

  const runUploadPrediction = async (file, model = DEFAULT_MODEL) => {
    setLoading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('model_name', model)

      const res = await fetch('/api/predict', { method: 'POST', body: formData })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Server error (${res.status})`)
      }
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message || 'Classification failed. Make sure the FastAPI server is running.')
    } finally {
      setLoading(false)
    }
  }

  const runSamplePrediction = async (sampleKey, model = DEFAULT_MODEL) => {
    setLoading(true)
    setError(null)
    setSelectedFile(null)
    setSelectedSample(sampleKey)
    const sampleObj = SAMPLES.find((s) => s.key === sampleKey)
    setPreviewUrl(sampleObj ? sampleObj.img : `/assets/${sampleKey}.jpg`)
    try {
      const res = await fetch('/api/predict-sample', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sample_name: sampleKey, model_name: model }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Server error (${res.status})`)
      }
      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(err.message || 'Sample classification failed.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image (JPG, JPEG, PNG, or WEBP).')
      return
    }
    setSelectedSample(null)
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
    setResult(null)
    setError(null)
  }

  const handleAnalyzeClick = () => {
    if (selectedFile) {
      runUploadPrediction(selectedFile, DEFAULT_MODEL)
    } else if (selectedSample) {
      runSamplePrediction(selectedSample, DEFAULT_MODEL)
    } else {
      fileInputRef.current?.click()
    }
  }

  const resetScan = () => {
    setResult(null)
    setPreviewUrl(null)
    setSelectedFile(null)
    setSelectedSample(null)
    setError(null)
    setNotes('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const startCamera = async () => {
    setError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera API is not supported in this browser.')
      return
    }
    try {
      let stream
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      }
      streamRef.current = stream
      setCameraOpen(true)
    } catch {
      setError('Camera permission denied or no camera device found.')
    }
  }

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setCameraOpen(false)
  }

  const capturePhoto = () => {
    if (!videoRef.current || !videoRef.current.videoWidth) {
      setError('Camera is still initializing—please try again in a moment.')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth
    canvas.height = videoRef.current.videoHeight
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const file = new File([blob], 'camera-scan.jpg', { type: 'image/jpeg' })
          stopCamera()
          handleFileSelect(file)
        }
      },
      'image/jpeg',
      0.92,
    )
  }

  const sortedProbs = result?.class_probabilities
    ? Object.entries(result.class_probabilities).sort((a, b) => b[1] - a[1])
    : []

  const stepsList = Array.isArray(result?.detailed_steps)
    ? result.detailed_steps
    : Array.isArray(result?.instructions)
      ? result.instructions
      : []

  return (
    <div className="animate-fade-up mx-auto w-full px-6 py-8 sm:px-10 lg:px-16">
      {/* Header */}
      <div className="mb-7">
        <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#064e3b]">
          AI Waste Classification
        </div>
        <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#0f2419] sm:text-5xl">
          Classify{' '}
          <span className="font-editorial italic font-normal text-[#064e3b]">Your Waste</span>
        </h1>
        <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#52665a] sm:text-sm">
          Upload a photo, capture with your camera, and let our AI identify the waste type, suggest
          the right dustbin and guide you to dispose of it properly.
        </p>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Dropzone + Sample Strip */}
        <div className="lg:col-span-7 space-y-5">
          {cameraOpen ? (
            <div className="rounded-2xl border-2 border-dashed border-[#6fa083] bg-white p-5 space-y-4">
              <div className="overflow-hidden rounded-xl bg-slate-900 aspect-16/10">
                <video ref={videoRef} autoPlay playsInline className="h-full w-full object-cover" />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b3b27] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#06281a] cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  Capture Photo
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="rounded-xl border border-[#dce4de] px-4 py-2.5 text-xs font-semibold text-[#52665a] hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragActive(false)
                if (e.dataTransfer.files?.[0]) handleFileSelect(e.dataTransfer.files[0])
              }}
              className={`relative flex min-h-[290px] flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition ${dragActive
                ? 'border-[#064e3b] bg-[#eef5f0]'
                : 'border-[#7ba88d] bg-white/80 hover:border-[#064e3b]'
                }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
              />

              {previewUrl ? (
                <div className="w-full space-y-4">
                  <div className="relative mx-auto h-60 w-full rounded-xl border border-[#dce4de] bg-[#f6f9f7] overflow-hidden">
                    <button
                      type="button"
                      onClick={resetScan}
                      title="Remove image"
                      className="absolute top-2.5 right-2.5 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#0f2419] shadow-sm border border-[#dce4de] transition hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <img
                      src={previewUrl}
                      alt="Uploaded waste"
                      className="h-full w-full object-contain"
                    />
                    {loading && (
                      <div className="absolute inset-0 bg-emerald-950/20 backdrop-blur-[1px]">
                        <div className="animate-scan-sweep absolute left-0 right-0 h-0.5 bg-emerald-400 shadow-[0_0_12px_2px_rgba(16,185,129,0.8)]" />
                        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-2 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-[#064e3b] shadow-sm">
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Analyzing waste...
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0b3b27] px-5 py-2 text-xs font-semibold text-white hover:bg-[#06281a] cursor-pointer"
                    >
                      <UploadCloud className="h-4 w-4" />
                      Choose Photo
                    </button>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#d6e0d9] bg-white px-5 py-2 text-xs font-semibold text-[#0f2419] hover:bg-slate-50 cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      Use Camera
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#e3ede6] text-[#064e3b]">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <div className="text-base font-bold text-[#0f2419]">
                    Drag &amp; drop a photo here
                  </div>
                  <p className="mt-1 text-xs text-[#64786d]">or upload from your device</p>

                  <div className="mt-3 flex items-center gap-1.5">
                    {['JPG', 'PNG', 'JPEG', 'WebP'].map((fmt) => (
                      <span
                        key={fmt}
                        className="rounded-md border border-[#e2ebe5] bg-[#fafbf9] px-2 py-0.5 text-[10px] font-medium text-[#52665a]"
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#0b3b27] px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-[#06281a] cursor-pointer"
                    >
                      <UploadCloud className="h-4 w-4" />
                      Choose Photo
                    </button>
                    <button
                      type="button"
                      onClick={startCamera}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#d6e0d9] bg-white px-5 py-2.5 text-xs font-semibold text-[#0f2419] shadow-2xs hover:bg-slate-50 cursor-pointer"
                    >
                      <Camera className="h-4 w-4" />
                      Use Camera
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Analyze Card + Two-Bin Sorting Guide */}
        <div className="lg:col-span-5 space-y-5">
          {/* Form Card */}
          <div className="rounded-2xl border border-[#e6ebe7] bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[#eef5f0] px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#064e3b]">
                <Sparkles className="h-4 w-4" />
                EcoSort Vision AI
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#064e3b]">
                Auto-selected
              </span>
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#0f2419]">
                <FileEdit className="h-3.5 w-3.5 text-[#064e3b]" />
                Item Notes (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Describe material or condition (optional, max 200 chars)"
                maxLength={200}
                className="w-full resize-none rounded-xl border border-[#dce4de] bg-[#fafbf9] px-3.5 py-2.5 text-xs text-[#0f2419] placeholder:text-[#94a69c] focus:border-[#064e3b] focus:outline-none"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={handleAnalyzeClick}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b3b27] px-5 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[#06281a] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing Waste...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Analyze Waste
                  </>
                )}
              </button>

              {(previewUrl || result) && (
                <button
                  type="button"
                  onClick={resetScan}
                  className="inline-flex items-center justify-center rounded-xl border border-[#dce4de] px-3.5 py-3 text-xs font-semibold text-[#52665a] hover:bg-slate-50 cursor-pointer"
                  title="Reset"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Two-Bin Sorting Guide Card */}
          <div className="rounded-2xl border border-[#dce8e0] bg-[#eef5f0]/75 p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0f2419]">
              <Info className="h-4 w-4 text-[#064e3b]" />
              Two-Bin Sorting Guide
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <img
                  src="/samples/blue_bin.jpg"
                  alt="Blue Dustbin"
                  className="h-16 w-14 shrink-0 rounded-lg object-contain mix-blend-multiply"
                />
                <div>
                  <span className="inline-block rounded-full bg-sky-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Blue Dustbin
                  </span>
                  <div className="mt-1 text-xs font-bold text-[#0f2419]">Dry &amp; Recyclable</div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#52665a]">
                    Cardboard, glass, metal, paper and plastic.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <img
                  src="/samples/green_bin.jpg"
                  alt="Green Dustbin"
                  className="h-16 w-14 shrink-0 rounded-lg object-contain mix-blend-multiply"
                />
                <div>
                  <span className="inline-block rounded-full bg-emerald-700 px-2.5 py-0.5 text-[10px] font-bold text-white">
                    Green Dustbin
                  </span>
                  <div className="mt-1 text-xs font-bold text-[#0f2419]">
                    Wet &amp; Biodegradable
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#52665a]">
                    Food scraps, fruit peels, vegetable waste, etc.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: Full Classification Results */}
      {result && (
        <div className="mt-10 animate-fade-up rounded-2xl border border-[#e6ebe7] bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#edf1ee] pb-5">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#064e3b]">
                Detected Waste Item
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <h2 className="font-display text-3xl font-extrabold text-[#0f2419]">
                  {result.detected_item || result.predicted_title}
                </h2>
                <span className="rounded-full bg-[#e3ede6] px-3 py-1 text-xs font-bold text-[#064e3b]">
                  Category: {result.predicted_title}
                </span>
                {result.distinct_categories && result.distinct_categories.length > 1 && (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 border border-amber-200">
                    Mixed Waste Pile · {result.distinct_categories.length} Categories
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-[#52665a]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Cpu className="h-3.5 w-3.5 text-[#064e3b]" />
                  {result.model_used}
                </span>
                {result.inference_ms !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {result.inference_ms} ms
                  </span>
                )}
                <span className="font-semibold text-[#064e3b]">{result.recyclability}</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#0b3b27] px-5 py-3 text-right text-white">
              <div className="text-[10px] uppercase tracking-wider text-emerald-200">
                Prediction Confidence
              </div>
              <div className="font-display text-2xl font-extrabold">{result.confidence}%</div>
            </div>
          </div>

          <div className={`rounded-2xl border p-5 ${getBinBadgeStyle(result.dustbin_color, result.bin_type).cls}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/90 text-2xl shadow-2xs">
                  {result.bin_icon || '♻️'}
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                    Correct Dustbin
                  </div>
                  <div className="text-base font-extrabold">{result.dustbin}</div>
                  <div className="text-xs opacity-85">
                    {result.bin_type} · Decomposition: {result.decomposition_time}
                  </div>
                </div>
              </div>
              <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold shadow-2xs">
                {getBinBadgeStyle(result.dustbin_color, result.bin_type).label}
              </span>
            </div>
          </div>

          {/* Multi-Item Detection & Dustbin Segregation Breakdown (only for multi-category images) */}
          {result.multi_items &&
            result.multi_items.length > 1 &&
            (result.distinct_categories?.length ?? 0) > 1 && (
            <div className="rounded-2xl border border-[#dce8e0] bg-[#fafbf9] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#064e3b]">
                    Multiple Waste Categories Detected ({result.multi_items.length})
                  </div>
                  <p className="text-[11px] text-[#52665a] mt-0.5">
                    Your image contains multiple waste categories. Separate them into the dustbins below:
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.distinct_categories.map((cat) => (
                    <span
                      key={cat}
                      className="rounded-full border border-[#d6e0d9] bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#0f2419]"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              {/* Dustbin Grouping Summary */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-900">
                      <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
                      Blue Dustbin (Dry &amp; Recyclable)
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-sky-800 border border-sky-200">
                      {(result.bin_summary?.blue_bin || result.multi_items.filter((m) => m.bin_type === 'dry')).length} items
                    </span>
                  </div>
                  {(result.bin_summary?.blue_bin || result.multi_items.filter((m) => m.bin_type === 'dry')).length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {(result.bin_summary?.blue_bin || result.multi_items.filter((m) => m.bin_type === 'dry')).map((m, i) => (
                        <span
                          key={i}
                          className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-sky-950"
                        >
                          {m.item} <span className="text-sky-600 font-normal">({m.category})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-sky-800/80">No dry recyclable items detected.</p>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-950">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
                      Green / Residual Bin (Wet &amp; Other Trash)
                    </span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-emerald-900 border border-emerald-200">
                      {(result.bin_summary?.other_bin || result.multi_items.filter((m) => m.bin_type !== 'dry')).length} items
                    </span>
                  </div>
                  {(result.bin_summary?.other_bin || result.multi_items.filter((m) => m.bin_type !== 'dry')).length > 0 ? (
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1.5">
                        {(result.bin_summary?.other_bin || result.multi_items.filter((m) => m.bin_type !== 'dry')).map((m, i) => (
                          <span
                            key={i}
                            className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-950"
                          >
                            {m.item} <span className="text-emerald-700 font-normal">({m.category})</span>
                          </span>
                        ))}
                      </div>
                      <p className="text-[10px] text-emerald-900/80">
                        Green Bin for organic/food scraps; General Residual Bin for soiled or non-recyclable waste.
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-emerald-900/80">No wet or residual trash items detected.</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {result.multi_items.map((m, idx) => {
                  const badge = getBinBadgeStyle('', m.bin_type)
                  return (
                    <div
                      key={idx}
                      className="flex flex-col justify-between rounded-xl border border-[#e2ebe5] bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#0f2419]">{m.item}</div>
                          <div className="text-[11px] text-[#52665a]">
                            {m.category} · {m.region}
                          </div>
                        </div>
                        <span className="rounded-md bg-[#eef5f0] px-2 py-0.5 text-[11px] font-bold text-[#064e3b]">
                          {m.confidence}%
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-[#edf1ee] pt-2">
                        <span className="text-[11px] font-medium text-[#0f2419]">{m.dustbin}</span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#064e3b]">
                Step-by-step disposal instructions
              </div>
              <div className="space-y-2.5">
                {stepsList.map((step, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-xl bg-[#fafbf9] p-3.5 border border-[#edf1ee]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0b3b27] text-[11px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span className="text-xs leading-relaxed text-[#0f2419] pt-0.5">{step}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div>
                <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[#52665a]">
                  Class Probabilities
                </div>
                <div className="space-y-2">
                  {sortedProbs.map(([cls, prob], idx) => (
                    <div key={cls} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="capitalize font-medium text-[#0f2419]">{cls}</span>
                        <span className="font-semibold text-[#0f2419]">{prob}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8eeea]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${idx === 0 ? 'bg-[#0b3b27]' : 'bg-[#b7c8be]'
                            }`}
                          style={{ width: `${Math.min(100, Math.max(2, prob))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
                  <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-emerald-900">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
                    Accepted
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(result.accepted_examples || []).slice(0, 3).map((ex, i) => (
                      <span
                        key={i}
                        className="rounded bg-white px-2 py-0.5 text-[10px] text-slate-700 border border-emerald-100"
                      >
                        {ex}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="mb-1.5 flex items-center gap-1 text-[11px] font-bold text-slate-700">
                    <XCircle className="h-3.5 w-3.5 text-amber-600" />
                    Avoid
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(result.rejected_examples || []).slice(0, 3).map((ex, i) => (
                      <span
                        key={i}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-slate-700"
                      >
                        {ex}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
