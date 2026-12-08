import { useEffect, useState } from 'react'
import {
  ArrowRight,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Leaf,
  Recycle,
  HelpCircle,
  Package,
  Wine,
  Box,
  FileText,
  Droplets,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Camera,
  Cpu,
  Zap,
} from 'lucide-react'

const CATEGORY_META = {
  cardboard: {
    icon: Package,
    badgeBg: 'bg-sky-100 text-sky-700',
    subtitle: 'Dry · Blue bin',
    co2: '0.9 kg CO₂ saved / kg',
    stream: 'dry',
  },
  glass: {
    icon: Wine,
    badgeBg: 'bg-emerald-100 text-emerald-700',
    subtitle: 'Dry · Blue bin',
    co2: '0.3 kg CO₂ saved / kg',
    stream: 'dry',
  },
  metal: {
    icon: Box,
    badgeBg: 'bg-amber-100 text-amber-700',
    subtitle: 'Dry · Blue bin',
    co2: '9.0 kg CO₂ saved / kg',
    stream: 'dry',
  },
  paper: {
    icon: FileText,
    badgeBg: 'bg-violet-100 text-violet-700',
    subtitle: 'Dry · Blue bin',
    co2: '1.1 kg CO₂ saved / kg',
    stream: 'dry',
  },
  plastic: {
    icon: Droplets,
    badgeBg: 'bg-rose-100 text-rose-700',
    subtitle: 'Dry · Blue bin',
    co2: '1.5 kg CO₂ saved / kg',
    stream: 'dry',
  },
  trash: {
    icon: HelpCircle,
    badgeBg: 'bg-slate-200/80 text-slate-600',
    subtitle: 'Please inspect',
    co2: 'Requires manual check',
    stream: 'inspect',
  },
}

export default function HomeView({ onNavigate, onQuickTestSample }) {
  const [categories, setCategories] = useState([])
  const [activeModal, setActiveModal] = useState(null)
  const [spotlightKey, setSpotlightKey] = useState('plastic')
  const [streamFilter, setStreamFilter] = useState('all')
  const [itemsPerWeek, setItemsPerWeek] = useState(14)

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.categories) setCategories(data.categories)
      })
      .catch(() => {})
  }, [])

  const fallbackCategories = [
    { key: 'cardboard', category_title: 'Cardboard' },
    { key: 'glass', category_title: 'Glass' },
    { key: 'metal', category_title: 'Metal' },
    { key: 'paper', category_title: 'Paper' },
    { key: 'plastic', category_title: 'Plastic' },
    { key: 'trash', category_title: 'Trash' },
  ]

  const displayCategories = categories.length > 0 ? categories : fallbackCategories
  const filteredCategories = displayCategories.filter((cat) => {
    if (streamFilter === 'all') return true
    const meta = CATEGORY_META[cat.key] || CATEGORY_META.trash
    return meta.stream === streamFilter
  })

  const spotlightCat =
    displayCategories.find((c) => c.key === spotlightKey) || displayCategories[0]
  const spotlightMeta = CATEGORY_META[spotlightKey] || CATEGORY_META.plastic

  // Interactive impact calculator numbers
  const annualItems = itemsPerWeek * 52
  const co2SavedKg = Math.round(annualItems * 0.14)
  const landfillDivertedKg = Math.round(annualItems * 0.085)
  const energySavedKwh = Math.round(annualItems * 0.38)

  return (
    <div className="animate-fade-up">
      {/* FULL-BLEED EDITORIAL HERO */}
      <section className="relative h-screen min-h-[620px] w-full overflow-hidden bg-[#16201a] text-white flex flex-col justify-between">
        {/* Background Image + Gradient Scrim */}
        <img
          src="/hero-bg.jpg"
          alt="EcoSort AI Editorial Background"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b140f]/85 via-[#0b140f]/45 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b140f]/80 via-transparent to-black/30" />

        {/* Spacer for overlaid navbar */}
        <div className="h-20" />

        {/* Main Hero Content */}
        <div className="relative z-10 mx-auto w-full px-6 py-6 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Editorial Headline */}
            <div className="lg:col-span-7 space-y-6">
              <h1 className="text-4xl font-medium tracking-tight text-white sm:text-6xl lg:text-[64px] lg:leading-[1.06]">
                Smarter sorting.
                <br />
                <span className="font-editorial italic font-normal text-emerald-200">
                  Cleaner tomorrow.
                </span>
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-white/80 sm:text-base">
                Powered by deep learning to make everyday waste classification effortless. Let
                artificial intelligence guide your waste sorting with intelligent classification and
                simple disposal instructions.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('classify')}
                  className="rounded-full bg-white px-6 py-3 text-xs font-semibold text-[#0f2419] shadow-sm transition hover:bg-white/90 active:scale-[0.98] cursor-pointer"
                >
                  Start classifying
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="rounded-full border border-white/25 bg-white/10 px-6 py-3 text-xs font-semibold text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
                >
                  Recycling guide
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Feature Strip */}
        <div className="relative z-10 border-t border-white/10 bg-[#07140d]/85 backdrop-blur-xs">
          <div className="mx-auto grid w-full grid-cols-2 gap-3 px-6 py-4 text-xs text-white/85 sm:grid-cols-4 sm:px-10 lg:px-16">
            <div className="flex items-center gap-2">
              <Recycle className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>Any Type of Waste</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>Instant AI Prediction</span>
            </div>
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>Right Dustbin Guidance</span>
            </div>
            <div className="flex items-center gap-2">
              <Leaf className="h-4 w-4 text-emerald-300 shrink-0" />
              <span>Responsible Disposal</span>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="bg-[#fafbf9] py-14 sm:py-16">
        <div className="mx-auto w-full px-6 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#064e3b]">
                How it works
              </div>
              <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#0f2419] sm:text-4xl">
                From a photo
                <br />
                to the right bin.
              </h2>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
              {[
                {
                  num: '01',
                  icon: Camera,
                  title: 'Capture or Upload',
                  desc: 'Take or upload a photo of any waste item.',
                },
                {
                  num: '02',
                  icon: Cpu,
                  title: 'AI Identifies',
                  desc: 'Our deep learning model recognizes and classifies the waste.',
                },
                {
                  num: '03',
                  icon: Recycle,
                  title: 'Get Guidance',
                  desc: 'See the correct dustbin and simple disposal steps.',
                },
              ].map((step) => {
                const Icon = step.icon
                return (
                  <div key={step.num} className="space-y-2.5">
                    <div className="flex items-center gap-3">
                      <span className="font-display text-2xl font-bold text-[#c5d3ca]">
                        {step.num}
                      </span>
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e3ede6] text-[#064e3b]">
                        <Icon className="h-5 w-5" />
                      </div>
                    </div>
                    <div className="text-sm font-bold text-[#0f2419]">{step.title}</div>
                    <p className="text-xs leading-relaxed text-[#52665a]">{step.desc}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* EXAMPLES OF WASTE (DARK FOREST GREEN) */}
      <section className="bg-[#0b291c] py-14 sm:py-16 text-white">
        <div className="mx-auto w-full px-6 sm:px-10 lg:px-16">
          <div className="mb-8">
            <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
              Examples of waste
            </div>
            <h2 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-white">
              Works for a wide range of waste.
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
            {displayCategories.map((cat) => {
              const isTrash = cat.key === 'trash'
              const cardImg = isTrash ? '/samples/food_waste.jpg' : `/samples/${cat.key}.jpg`
              const cardLabel = isTrash ? 'Food Waste' : cat.category_title || cat.key
              return (
                <div
                  key={cat.key}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-white/5 text-center"
                >
                  <div className="h-28 w-full overflow-hidden">
                    <img
                      src={cardImg}
                      alt={cardLabel}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="py-2.5 text-xs font-semibold capitalize text-white">
                    {cardLabel}
                  </div>
                </div>
              )
            })}

            <button
              type="button"
              onClick={() => onNavigate('classify')}
              className="flex flex-col items-center justify-center rounded-2xl border border-white/15 bg-white/5 p-4 text-center transition hover:border-emerald-400/60 hover:bg-white/10 cursor-pointer min-h-[140px]"
            >
              <span className="text-xl tracking-widest text-emerald-300 mb-1">•••</span>
              <span className="text-xs font-semibold text-white/90">And many more</span>
            </button>
          </div>
        </div>
      </section>

      {/* SORTING MADE SIMPLE — TWO BINS */}
      <section className="bg-[#fafbf9] py-14 sm:py-16">
        <div className="mx-auto w-full px-6 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#064e3b]">
                Sorting made simple
              </div>
              <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-[#0f2419] sm:text-4xl">
                Two bins,
                <br />a cleaner planet.
              </h2>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="flex items-center gap-5 rounded-2xl border border-sky-200 bg-sky-50/60 p-5">
                <img
                  src="/samples/blue_bin.jpg"
                  alt="Blue Dustbin"
                  className="h-28 w-24 shrink-0 rounded-xl object-contain mix-blend-multiply"
                />
                <div>
                  <span className="inline-block rounded-full bg-sky-600 px-3 py-0.5 text-[10px] font-bold text-white">
                    Blue Dustbin
                  </span>
                  <div className="mt-1.5 text-sm font-bold text-[#0f2419]">
                    Dry &amp; Recyclable Waste
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#52665a]">
                    Most non-organic waste (e.g., cardboard, glass, metal, paper, plastic, etc.).
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                <img
                  src="/samples/green_bin.jpg"
                  alt="Green Dustbin"
                  className="h-28 w-24 shrink-0 rounded-xl object-contain mix-blend-multiply"
                />
                <div>
                  <span className="inline-block rounded-full bg-emerald-700 px-3 py-0.5 text-[10px] font-bold text-white">
                    Green Dustbin
                  </span>
                  <div className="mt-1.5 text-sm font-bold text-[#0f2419]">
                    Wet &amp; Biodegradable Waste
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#52665a]">
                    Organic waste (e.g., food scraps, fruit peels, vegetable waste, etc.).
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OUR RESEARCH — THREE MODELS (DARK FOREST GREEN) */}
      <section className="bg-[#0b291c] py-14 sm:py-16 text-white">
        <div className="mx-auto w-full px-6 sm:px-10 lg:px-16">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                Our research
              </div>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">
                Three models. Real results.
              </h2>
              <p className="text-xs leading-relaxed text-white/75">
                A comparison of Custom CNN, ResNet-18, and DenseNet-121 on a common 600-image test
                set.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { name: 'Custom CNN', acc: '33.17% Acc' },
                  { name: 'ResNet-18', acc: '71.00% Acc' },
                  { name: 'DenseNet-121', acc: '72.67% Acc' },
                ].map((m) => (
                  <div
                    key={m.name}
                    className="rounded-xl border border-white/15 bg-white/5 p-4 text-center"
                  >
                    <Cpu className="mx-auto h-5 w-5 text-emerald-300 mb-2" />
                    <div className="text-sm font-bold text-white">{m.name}</div>
                    <div className="mt-0.5 text-[11px] text-emerald-300">{m.acc}</div>
                  </div>
                ))}
              </div>

              <div className="flex justify-start lg:justify-center">
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-xs font-semibold text-[#0f2419] shadow-sm transition hover:bg-white/90 cursor-pointer"
                >
                  Explore Recycling Guide
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORY DETAIL MODAL */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="animate-fade-up w-full max-w-2xl overflow-hidden rounded-2xl border border-[#e6ebe7] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#edf1ee] px-6 py-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#064e3b]">
                  Material Guide
                </span>
                <h3 className="font-display text-xl font-extrabold text-[#0f2419] capitalize">
                  {activeModal.category_title || activeModal.key}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="flex flex-col sm:flex-row gap-5">
                <img
                  src={activeModal.image_url || `/assets/${activeModal.key}.jpg`}
                  alt={activeModal.key}
                  className="h-36 w-full sm:w-44 rounded-xl object-cover border border-[#e6ebe7]"
                />
                <div className="space-y-2.5 flex-1">
                  <div className="flex flex-wrap gap-2">
                    {activeModal.dustbin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#064e3b] px-3 py-1 text-[11px] font-semibold text-white">
                        <Recycle className="h-3 w-3" />
                        {activeModal.dustbin}
                      </span>
                    )}
                    {activeModal.decomposition_time && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#f0f5f2] px-3 py-1 text-[11px] font-semibold text-[#334b3e]">
                        <Clock className="h-3 w-3" />
                        {activeModal.decomposition_time}
                      </span>
                    )}
                  </div>
                  {activeModal.material_profile && (
                    <p className="text-xs leading-relaxed text-[#4b5e53]">
                      {activeModal.material_profile}
                    </p>
                  )}
                </div>
              </div>

              {(activeModal.accepted_examples || activeModal.rejected_examples) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                      Accepted
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {(activeModal.accepted_examples || []).slice(0, 5).map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-950">
                      <XCircle className="h-4 w-4 text-amber-600" />
                      Avoid / Inspect
                    </div>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {(activeModal.rejected_examples || []).slice(0, 5).map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeModal.environmental_tip && (
                <div className="flex items-start gap-2 rounded-xl bg-[#eef5f0] p-3.5 text-xs text-[#064e3b]">
                  <Leaf className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{activeModal.environmental_tip}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#edf1ee] bg-[#fafbf9] px-6 py-3.5">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-lg px-4 py-2 text-xs font-semibold text-[#52665a] hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const key = activeModal.key
                  setActiveModal(null)
                  onQuickTestSample(key)
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#064e3b] px-4 py-2 text-xs font-semibold text-white hover:bg-[#053e2f] cursor-pointer"
              >
                Classify {activeModal.key} sample
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
