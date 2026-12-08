import { useEffect, useState } from 'react'
import {
  Recycle,
  Leaf,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Zap,
  ArrowRight,
} from 'lucide-react'

const SAMPLE_IMG_MAP = {
  cardboard: '/samples/cardboard.jpg',
  glass: '/samples/glass.jpg',
  metal: '/samples/metal.jpg',
  paper: '/samples/paper.jpg',
  plastic: '/samples/plastic.jpg',
  trash: '/samples/food_waste.jpg',
}

function getBinMeta(cat = {}) {
  const binType = (cat.bin_type || '').toLowerCase()
  const color = (cat.dustbin_color || '').toLowerCase()
  if (binType.includes('dry') || color.includes('blue') || color === '#1d4ed8') {
    return { label: 'Blue Bin · Dry', pill: 'bg-sky-50 text-sky-800 border-sky-200' }
  }
  if (binType.includes('wet') || color.includes('green') || color === '#15803d') {
    return { label: 'Green Bin · Wet', pill: 'bg-emerald-50 text-emerald-800 border-emerald-200' }
  }
  return { label: 'Inspect First', pill: 'bg-amber-50 text-amber-800 border-amber-200' }
}

export default function GuideView({ onNavigate }) {
  const [categories, setCategories] = useState([])
  const [selectedKey, setSelectedKey] = useState('cardboard')
  const [search, setSearch] = useState('')
  const [itemsPerWeek, setItemsPerWeek] = useState(14)

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.categories) setCategories(data.categories)
      })
      .catch(() => {})
  }, [])

  const filtered = categories.filter((c) => {
    const q = search.toLowerCase().trim()
    if (!q) return true
    return (
      c.key.toLowerCase().includes(q) ||
      (c.category_title || '').toLowerCase().includes(q) ||
      (c.accepted_examples || []).some((e) => e.toLowerCase().includes(q))
    )
  })

  const active =
    filtered.find((c) => c.key === selectedKey) || filtered[0] || categories[0]

  const annualItems = itemsPerWeek * 52
  const co2SavedKg = Math.round(annualItems * 0.14)
  const landfillDivertedKg = Math.round(annualItems * 0.085)
  const energySavedKwh = Math.round(annualItems * 0.38)

  return (
    <div className="animate-fade-up mx-auto w-full px-6 py-8 sm:px-10 lg:px-16 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#064e3b]">
            Smart Segregation &amp; Impact
          </div>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#0f2419] sm:text-5xl">
            Recycling{' '}
            <span className="font-editorial italic font-normal text-[#064e3b]">Guide</span>
          </h1>
          <p className="mt-2 max-w-xl text-xs text-[#52665a] sm:text-sm">
            Explore accepted materials, contamination rules, and the annual environmental impact of
            consistent sorting.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64786d]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search items (e.g. bottle, can, box)..."
            className="w-full rounded-xl border border-[#dce4de] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0f2419] placeholder:text-[#94a69c] focus:border-[#064e3b] focus:outline-none"
          />
        </div>
      </div>

      {/* Category Selector Cards */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {filtered.map((cat) => {
            const isSelected = active?.key === cat.key
            const binMeta = getBinMeta(cat)
            const imgSrc = SAMPLE_IMG_MAP[cat.key] || cat.image_url
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedKey(cat.key)}
                className={`group overflow-hidden rounded-2xl border text-left transition cursor-pointer ${
                  isSelected
                    ? 'border-[#064e3b] ring-2 ring-[#064e3b]/20 bg-white shadow-sm'
                    : 'border-[#e2ebe5] bg-white hover:border-[#064e3b]/50'
                }`}
              >
                <div className="h-24 w-full overflow-hidden bg-slate-100">
                  <img
                    src={imgSrc}
                    alt={cat.category_title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="text-xs font-bold text-[#0f2419] truncate">
                    {cat.category_title}
                  </div>
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${binMeta.pill}`}
                  >
                    {binMeta.label}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}

      {/* Selected Category Detail */}
      {active && (
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[#e6ebe7] bg-white p-6 sm:p-8 lg:grid-cols-12 shadow-xs">
          <div className="lg:col-span-5 space-y-4">
            <img
              src={SAMPLE_IMG_MAP[active.key] || active.image_url}
              alt={active.category_title}
              className="h-60 w-full rounded-xl object-cover border border-[#e6ebe7]"
            />
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0b3b27] px-3.5 py-1 text-xs font-semibold text-white">
                <Recycle className="h-3.5 w-3.5" />
                {active.dustbin}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f0f5f2] px-3.5 py-1 text-xs font-semibold text-[#334b3e]">
                <Clock className="h-3.5 w-3.5" />
                {active.decomposition_time}
              </span>
            </div>
            {active.material_profile && (
              <p className="text-xs leading-relaxed text-[#52665a]">{active.material_profile}</p>
            )}
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf1ee] pb-4">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-[#0f2419]">
                  {active.category_title}
                </h2>
                <div className="mt-0.5 text-xs font-semibold text-[#064e3b]">
                  Recyclability: {active.recyclability}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('classify')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b3b27] px-4 py-2 text-xs font-semibold text-white hover:bg-[#06281a] cursor-pointer"
              >
                Scan an item
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  Accepted Items
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {(active.accepted_examples || []).slice(0, 5).map((ex, i) => (
                    <li key={i}>• {ex}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber-950">
                  <XCircle className="h-4 w-4 text-amber-600" />
                  Avoid / Inspect First
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {(active.rejected_examples || []).slice(0, 5).map((ex, i) => (
                    <li key={i}>• {ex}</li>
                  ))}
                </ul>
              </div>
            </div>

            {active.environmental_tip && (
              <div className="flex items-start gap-2.5 rounded-xl bg-[#eef5f0] p-4 text-xs text-[#064e3b]">
                <Leaf className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{active.environmental_tip}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Impact Simulator */}
      <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-[#dce8e0] bg-[#eef5f0]/75 p-6 sm:p-8 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#064e3b]">
            <Zap className="h-3.5 w-3.5" />
            Habit Impact Simulator
          </div>
          <h3 className="font-display text-2xl font-extrabold text-[#0f2419]">
            See what consistent sorting adds up to.
          </h3>
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#0f2419]">
              <span>Items sorted per week</span>
              <span className="rounded-lg bg-[#0b3b27] px-2.5 py-1 text-white">
                {itemsPerWeek} items / week
              </span>
            </div>
            <input
              type="range"
              min="5"
              max="60"
              value={itemsPerWeek}
              onChange={(e) => setItemsPerWeek(Number(e.target.value))}
              className="w-full accent-[#0b3b27] cursor-pointer"
            />
          </div>
        </div>

        <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-white border border-[#e2ebe5] p-4 text-center">
            <div className="font-display text-2xl font-extrabold text-[#064e3b]">{co2SavedKg} kg</div>
            <div className="mt-0.5 text-xs font-semibold text-[#0f2419]">CO₂ Avoided / yr</div>
          </div>
          <div className="rounded-xl bg-white border border-[#e2ebe5] p-4 text-center">
            <div className="font-display text-2xl font-extrabold text-[#064e3b]">
              {landfillDivertedKg} kg
            </div>
            <div className="mt-0.5 text-xs font-semibold text-[#0f2419]">Diverted / yr</div>
          </div>
          <div className="rounded-xl bg-white border border-[#e2ebe5] p-4 text-center">
            <div className="font-display text-2xl font-extrabold text-[#064e3b]">
              {energySavedKwh} kWh
            </div>
            <div className="mt-0.5 text-xs font-semibold text-[#0f2419]">Energy Saved / yr</div>
          </div>
        </div>
      </div>
    </div>
  )
}
