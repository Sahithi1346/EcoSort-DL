import { useEffect, useState } from 'react'
import { CheckCircle2, XCircle, Leaf, Recycle, Clock } from 'lucide-react'

export default function WasteGuideSection() {
  const [categories, setCategories] = useState([])
  const [selectedKey, setSelectedKey] = useState('plastic')

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.categories) {
          setCategories(data.categories)
        }
      })
      .catch(() => {})
  }, [])

  const active = categories.find((c) => c.key === selectedKey) || categories[0]

  if (categories.length === 0) {
    return null
  }

  return (
    <section id="guide" className="border-t border-slate-200/80 bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-2xl">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Segregation Encyclopedia
          </span>
          <h2 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
            Know what goes in every bin
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Explore all 6 waste categories trained in EcoSort AI—complete with accepted items,
            contamination warnings, and environmental impact.
          </p>
        </div>

        {/* Category Selector Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 mb-8">
          {categories.map((cat) => {
            const isSelected = cat.key === active?.key
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedKey(cat.key)}
                className={`group overflow-hidden rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'border-emerald-700 ring-2 ring-emerald-700/20 shadow-md'
                    : 'border-slate-200 hover:border-emerald-400 hover:shadow-xs'
                }`}
              >
                <div className="relative h-24 w-full overflow-hidden bg-slate-100">
                  <img
                    src={cat.image_url}
                    alt={cat.category_title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 via-transparent to-transparent" />
                  <span className="absolute bottom-2 left-2.5 text-xs font-bold text-white capitalize">
                    {cat.key}
                  </span>
                </div>
                <div className="bg-white px-3 py-2">
                  <div className="truncate text-xs font-semibold text-slate-800">
                    {cat.bin_type}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Selected Category Detail Card */}
        {active && (
          <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-[#f8fbf9] p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <img
                  src={active.image_url}
                  alt={active.category_title}
                  className="h-56 w-full object-cover"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-3 py-1 text-xs font-semibold text-white">
                  <Recycle className="h-3.5 w-3.5" />
                  {active.dustbin}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  {active.decomposition_time}
                </span>
              </div>
              {active.material_profile && (
                <p className="text-sm leading-relaxed text-slate-600">
                  {active.material_profile}
                </p>
              )}
            </div>

            <div className="lg:col-span-7 space-y-6">
              <div>
                <h3 className="font-display text-2xl font-extrabold text-slate-900">
                  {active.category_title}
                </h3>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Recyclability: {active.recyclability}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-emerald-100 bg-white p-4">
                  <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Accepted
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {(active.accepted_examples || []).map((ex, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                    <XCircle className="h-4 w-4 text-amber-600" />
                    Rejected / Contaminated
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {(active.rejected_examples || []).map((ex, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        <span>{ex}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {active.recycling_process && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                    How It&apos;s Recycled
                  </h4>
                  <p className="text-xs leading-relaxed text-slate-700">
                    {active.recycling_process}
                  </p>
                </div>
              )}

              {active.environmental_tip && (
                <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 p-4 text-xs text-emerald-950 border border-emerald-200/70">
                  <Leaf className="h-4 w-4 shrink-0 text-emerald-700 mt-0.5" />
                  <span>{active.environmental_tip}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
