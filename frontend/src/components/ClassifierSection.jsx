import { useState, useRef } from 'react'
import {
  Upload,
  Camera,
  Sparkles,
  CheckCircle2,
  XCircle,
  Recycle,
  Clock,
  Cpu,
  AlertTriangle,
  Leaf,
  Loader2,
  Trash2,
  ArrowRight,
} from 'lucide-react'

const MODELS = [
  { id: 'densenet121', label: 'DenseNet-121', badge: 'Best Accuracy' },
  { id: 'resnet18', label: 'ResNet-18', badge: 'Balanced' },
  { id: 'custom_cnn', label: 'Custom CNN', badge: 'Lightweight' },
]

const SAMPLES = [
  { key: 'plastic', label: 'Plastic' },
  { key: 'cardboard', label: 'Cardboard' },
  { key: 'glass', label: 'Glass' },
  { key: 'metal', label: 'Metal' },
  { key: 'paper', label: 'Paper' },
  { key: 'trash', label: 'Trash' },
]

function getBinStyles(dustbinColor = '') {
  const c = dustbinColor.toLowerCase()
  if (c.includes('blue')) {
    return {
      bg: 'bg-sky-50 border-sky-200',
      badge: 'bg-sky-600 text-white',
      text: 'text-sky-900',
    }
  }
  if (c.includes('green')) {
    return {
      bg: 'bg-emerald-50 border-emerald-200',
      badge: 'bg-emerald-700 text-white',
      text: 'text-emerald-950',
    }
  }
  if (c.includes('yellow') || c.includes('amber')) {
    return {
      bg: 'bg-amber-50 border-amber-200',
      badge: 'bg-amber-600 text-white',
      text: 'text-amber-950',
    }
  }
  return {
    bg: 'bg-slate-100 border-slate-300',
    badge: 'bg-slate-700 text-white',
    text: 'text-slate-900',
  }
}

export default function ClassifierSection({ apiOnline }) {
  const [selectedModel, setSelectedModel] = useState('densenet121')
  const [previewUrl, setPreviewUrl] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [selectedSample, setSelectedSample] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [history, setHistory] = useState([])
  const [dragActive, setDragActive] = useState(false)

  // Camera state
  const [cameraOpen, setCameraOpen] = useState(false)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const fileInputRef = useRef(null)

  const recordHistory = (data, imgUrl) => {
    setHistory((prev) => [
      {
        id: Date.now(),
        title: data.predicted_title,
        cls: data.predicted_class,
        confidence: data.confidence,
        dustbin: data.dustbin,
        model: data.model_used,
        imgUrl,
      },
      ...prev.slice(0, 5),
    ])
  }

  const runUploadPrediction = async (file, model = selectedModel) => {
    setLoading(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('model_name', model)

      const res = await fetch('/api/predict', {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Server error (${res.status})`)
      }
      const data = await res.json()
      setResult(data)
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
      recordHistory(data, url)
    } catch (err) {
      setError(err.message || 'Failed to classify image. Is the FastAPI backend running?')
    } finally {
      setLoading(false)
    }
  }

  const runSamplePrediction = async (sampleKey, model = selectedModel) => {
    setLoading(true)
    setError(null)
    setSelectedFile(null)
    setSelectedSample(sampleKey)
    const sampleUrl = `/assets/${sampleKey}.jpg`
    setPreviewUrl(sampleUrl)

    try {
      const res = await fetch('/api/predict-sample', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sample_name: sampleKey,
          model_name: model,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.detail || `Server error (${res.status})`)
      }
      const data = await res.json()
      setResult(data)
      recordHistory(data, sampleUrl)
    } catch (err) {
      setError(err.message || 'Failed to classify sample image.')
    } finally {
      setLoading(false)
    }
  }

  const handleFileChange = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, WEBP).')
      return
    }
    setSelectedSample(null)
    setSelectedFile(file)
    runUploadPrediction(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragActive(false)
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0])
    }
  }

  const startCamera = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setCameraOpen(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      }, 50)
    } catch {
      setError('Camera access denied or unavailable. Please upload an image instead.')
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
    if (!videoRef.current) return
    const canvas = document.createElement('canvas')
    canvas.width = videoRef.current.videoWidth || 640
    canvas.height = videoRef.current.videoHeight || 480
    const ctx = canvas.getContext('2d')
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'webcam-capture.jpg', { type: 'image/jpeg' })
        stopCamera()
        setSelectedFile(file)
        runUploadPrediction(file)
      }
    }, 'image/jpeg', 0.92)
  }

  const sortedProbs = result?.class_probabilities
    ? Object.entries(result.class_probabilities).sort((a, b) => b[1] - a[1])
    : []

  const binStyle = getBinStyles(result?.dustbin_color)

  const stepsList = Array.isArray(result?.detailed_steps)
    ? result.detailed_steps
    : Array.isArray(result?.instructions)
      ? result.instructions
      : result?.instructions
        ? [result.instructions]
        : []

  return (
    <section id="classifier" className="py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Hero Header */}
        <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-xs font-semibold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              Powered by PyTorch Deep Learning
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Sort waste accurately in{' '}
              <span className="text-emerald-700">one click.</span>
            </h1>
            <p className="mt-3 text-base text-slate-600 sm:text-lg">
              Upload a photo, use your webcam, or test with real material samples to get instant
              bin recommendations, recycling steps, and environmental impact insights.
            </p>
          </div>

          {/* Model Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Inference Model
            </span>
            <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs">
              {MODELS.map((m) => {
                const active = selectedModel === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedModel(m.id)
                      if (selectedFile) runUploadPrediction(selectedFile, m.id)
                      else if (selectedSample) runSamplePrediction(selectedSample, m.id)
                    }}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span>{m.label}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                        active
                          ? 'bg-emerald-600 text-emerald-50'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {m.badge}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: Upload + Camera + Sample Gallery */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
              {/* Upload / Dropzone or Camera */}
              {cameraOpen ? (
                <div className="space-y-4">
                  <div className="relative overflow-hidden rounded-2xl bg-slate-900 aspect-4/3">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={capturePhoto}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 transition"
                    >
                      <Camera className="h-4 w-4" />
                      Capture &amp; Classify
                    </button>
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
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
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
                    dragActive
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-slate-200 bg-slate-50/60 hover:border-emerald-500 hover:bg-emerald-50/30'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />

                  {previewUrl ? (
                    <div className="w-full space-y-3">
                      <div className="relative mx-auto aspect-4/3 w-full overflow-hidden rounded-xl border border-slate-200 bg-white">
                        <img
                          src={previewUrl}
                          alt="Uploaded waste preview"
                          className="h-full w-full object-contain"
                        />
                        {loading && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-xs">
                            <Loader2 className="h-8 w-8 animate-spin text-emerald-700" />
                            <span className="mt-2 text-xs font-semibold text-emerald-900">
                              Analyzing material...
                            </span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-500">
                        Click or drag another image here to re-scan
                      </p>
                    </div>
                  ) : (
                    <div className="py-6">
                      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 transition-transform group-hover:scale-105">
                        <Upload className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-semibold text-slate-800">
                        Drop a waste image here, or{' '}
                        <span className="text-emerald-700 underline decoration-emerald-300 underline-offset-2">
                          browse files
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Supports JPG, PNG, WEBP up to 10MB
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Action buttons */}
              {!cameraOpen && (
                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={startCamera}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Camera className="h-4 w-4" />
                    Use Camera
                  </button>
                </div>
              )}

              {error && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* 1-Click Real Sample Gallery */}
            <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">
                  Quick Test Samples
                </h2>
                <span className="text-xs text-slate-500">Click any photo to classify</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {SAMPLES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    disabled={loading}
                    onClick={() => runSamplePrediction(s.key)}
                    className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left transition hover:border-emerald-500 hover:shadow-sm disabled:opacity-60"
                  >
                    <img
                      src={`/assets/${s.key}.jpg`}
                      alt={s.label}
                      className="h-20 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="bg-white/95 px-2 py-1 text-center text-xs font-semibold text-slate-800">
                      {s.label}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Classification Results & Recommendations */}
          <div className="lg:col-span-7">
            {!result ? (
              <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-3xl border border-slate-200/90 bg-white p-8 text-center shadow-sm">
                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                  <Recycle className="h-8 w-8" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Ready to analyze waste
                </h3>
                <p className="mt-2 max-w-md text-sm text-slate-500">
                  Upload an image on the left or click one of the 6 quick test samples to see
                  real-time PyTorch classification, bin assignment, and recycling instructions.
                </p>
                {!apiOnline && (
                  <p className="mt-4 rounded-xl bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800 border border-amber-200">
                    Start the backend with{' '}
                    <code className="font-mono font-semibold">uvicorn api:app --port 8000</code>
                  </p>
                )}
              </div>
            ) : (
              <div className="animate-fade-up space-y-5">
                {/* Top Prediction + Bin Banner */}
                <div className="rounded-3xl border border-slate-200/90 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                        Detected Category
                      </span>
                      <h2 className="font-display mt-1 text-3xl font-extrabold text-slate-900">
                        {result.predicted_title}
                      </h2>
                      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                          <Cpu className="h-3.5 w-3.5 text-emerald-700" />
                          {result.model_used}
                        </span>
                        {result.inference_ms !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {result.inference_ms} ms
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800">
                          {result.recyclability}
                        </span>
                      </div>
                    </div>

                    {/* Confidence Pill */}
                    <div className="rounded-2xl bg-emerald-700 px-5 py-3 text-right text-white shadow-xs">
                      <div className="text-[11px] font-medium uppercase tracking-wider text-emerald-100">
                        Confidence
                      </div>
                      <div className="font-display text-2xl font-extrabold">
                        {result.confidence}%
                      </div>
                    </div>
                  </div>

                  {/* Dustbin Recommendation Card */}
                  <div className={`mt-5 rounded-2xl border p-4 ${binStyle.bg}`}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{result.bin_icon || '♻️'}</span>
                        <div>
                          <div className={`text-sm font-bold ${binStyle.text}`}>
                            {result.dustbin}
                          </div>
                          <div className="text-xs text-slate-600">
                            Stream: <span className="font-semibold">{result.bin_type}</span> ·
                            Decomposition: <span className="font-semibold">{result.decomposition_time}</span>
                          </div>
                        </div>
                      </div>
                      <span className={`rounded-lg px-3 py-1 text-xs font-bold ${binStyle.badge}`}>
                        {result.dustbin_color}
                      </span>
                    </div>
                  </div>

                  {result.verification_required && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                      <span>
                        Manual verification recommended — check for food residue or mixed materials before binning.
                      </span>
                    </div>
                  )}

                  {result.environmental_savings && Object.keys(result.environmental_savings).length > 0 && (
                    <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {Object.entries(result.environmental_savings).map(([k, v]) => (
                        <div
                          key={k}
                          className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2.5"
                        >
                          <div className="text-[11px] font-medium text-emerald-800">{k}</div>
                          <div className="mt-0.5 text-xs font-bold text-emerald-950">{v}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Class Probabilities */}
                  <div className="mt-6">
                    <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Class Probability Breakdown
                    </h3>
                    <div className="space-y-2.5">
                      {sortedProbs.map(([cls, prob], idx) => (
                        <div key={cls} className="space-y-1">
                          <div className="flex justify-between text-xs font-medium">
                            <span className="capitalize text-slate-700">{cls}</span>
                            <span className="font-semibold text-slate-900">{prob}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                idx === 0 ? 'bg-emerald-600' : 'bg-slate-300'
                              }`}
                              style={{ width: `${Math.min(100, Math.max(2, prob))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Disposal Steps & Accepted/Rejected */}
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm">
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                      <ArrowRight className="h-4 w-4 text-emerald-700" />
                      Disposal Instructions
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-600">
                      {stepsList.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[10px] font-bold text-emerald-800">
                            {i + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                    {result.environmental_tip && (
                      <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                        <Leaf className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                        <span>{result.environmental_tip}</span>
                      </div>
                    )}
                  </div>

                  <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4">
                    <div>
                      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        Accepted Items
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(result.accepted_examples || []).slice(0, 6).map((item, i) => (
                          <span
                            key={i}
                            className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 border border-emerald-100"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600">
                        <XCircle className="h-4 w-4 text-amber-600" />
                        Avoid Putting In This Bin
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {(result.rejected_examples || []).slice(0, 6).map((item, i) => (
                          <span
                            key={i}
                            className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Scan History */}
            {history.length > 0 && (
              <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Recent Scans
                  </span>
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {history.map((item) => (
                    <div
                      key={item.id}
                      className="flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50 pr-3 overflow-hidden"
                    >
                      <img
                        src={item.imgUrl}
                        alt={item.cls}
                        className="h-11 w-11 object-cover"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-800">{item.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.confidence}% · {item.model}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
