import { useEffect, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from 'recharts'
import { Award, Gauge, Layers, Activity } from 'lucide-react'

const MODEL_LABELS = {
  densenet121: 'DenseNet-121',
  resnet18: 'ResNet-18',
  custom_cnn: 'Custom CNN',
}

export default function BenchmarksSection() {
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('comparison')
  const [activeModel, setActiveModel] = useState('densenet121')

  useEffect(() => {
    fetch('/api/metrics')
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res) setData(res)
      })
      .catch(() => {})
  }, [])

  if (!data?.evaluation?.models) {
    return null
  }

  const { evaluation, histories } = data
  const models = evaluation.models
  const classes = evaluation.classes || []
  const bestKey = evaluation.best_accuracy_model || 'densenet121'
  const bestStats = models[bestKey]

  const comparisonChartData = Object.entries(models).map(([key, m]) => ({
    name: MODEL_LABELS[key] || key,
    Accuracy: m.accuracy,
    Precision: m.precision_macro,
    Recall: m.recall_macro,
    'F1 Score': m.f1_macro,
  }))

  const activeHistory = histories?.[activeModel]
  const trainingChartData = activeHistory
    ? activeHistory.epochs.map((ep, i) => ({
        epoch: `Epoch ${ep}`,
        'Train Acc': activeHistory.train_acc[i],
        'Val Acc': activeHistory.val_acc[i],
        'Train Loss': activeHistory.train_loss[i],
        'Val Loss': activeHistory.val_loss[i],
      }))
    : []

  const matrix = models[activeModel]?.confusion_matrix || []
  const maxMatrixVal = Math.max(1, ...matrix.flat())

  return (
    <section id="benchmarks" className="border-t border-slate-200/80 bg-[#f7faf8] py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Model Evaluation
            </span>
            <h2 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-slate-900">
              Architecture Benchmarks
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Side-by-side evaluation of all 3 PyTorch models on the{' '}
              {bestStats?.test_samples || 600}-image test split across {classes.length} waste
              classes.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs">
            {[
              { id: 'comparison', label: 'Metric Comparison' },
              { id: 'training', label: 'Training Curves' },
              { id: 'matrix', label: 'Confusion Matrix' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Top Model</span>
              <Award className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="font-display mt-2 text-2xl font-extrabold text-slate-900">
              {MODEL_LABELS[bestKey] || bestKey}
            </div>
            <div className="mt-1 text-xs text-emerald-700 font-medium">
              Highest accuracy &amp; macro F1
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Best Test Accuracy</span>
              <Activity className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="font-display mt-2 text-2xl font-extrabold text-slate-900">
              {bestStats?.accuracy}%
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Macro F1: {bestStats?.f1_macro}%
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Inference Latency</span>
              <Gauge className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="font-display mt-2 text-2xl font-extrabold text-slate-900">
              {bestStats?.inference_time_ms} ms
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Per-image forward pass
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Evaluation Split</span>
              <Layers className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="font-display mt-2 text-2xl font-extrabold text-slate-900">
              {bestStats?.test_samples} images
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Balanced across {classes.length} categories
            </div>
          </div>
        </div>

        {/* Main Benchmark Panel */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {tab === 'comparison' && (
            <div className="space-y-8">
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonChartData} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#64748b' }} unit="%" />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="Accuracy" fill="#047857" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Precision" fill="#0d9488" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Recall" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="F1 Score" fill="#64748b" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 pr-4">Model</th>
                      <th className="py-3 px-4">Accuracy</th>
                      <th className="py-3 px-4">Precision</th>
                      <th className="py-3 px-4">Recall</th>
                      <th className="py-3 px-4">F1 (Macro)</th>
                      <th className="py-3 pl-4">Latency</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {Object.entries(models).map(([key, m]) => (
                      <tr key={key} className="hover:bg-slate-50/80">
                        <td className="py-3 pr-4 font-semibold text-slate-900">
                          {MODEL_LABELS[key] || key}
                          {key === bestKey && (
                            <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                              Best
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium">{m.accuracy}%</td>
                        <td className="py-3 px-4">{m.precision_macro}%</td>
                        <td className="py-3 px-4">{m.recall_macro}%</td>
                        <td className="py-3 px-4">{m.f1_macro}%</td>
                        <td className="py-3 pl-4">{m.inference_time_ms} ms</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'training' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-slate-900">
                  Accuracy &amp; Loss per Epoch
                </h3>
                <div className="flex gap-1.5">
                  {Object.keys(models).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveModel(key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        activeModel === key
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {MODEL_LABELS[key] || key}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="h-72 rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
                  <div className="mb-2 text-xs font-bold text-slate-600">Accuracy (%)</div>
                  <ResponsiveContainer width="100%" height="90%">
                    <LineChart data={trainingChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line
                        type="monotone"
                        dataKey="Train Acc"
                        stroke="#047857"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="Val Acc"
                        stroke="#0284c7"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-72 rounded-2xl border border-slate-100 bg-slate-50/50 p-4">
                  <div className="mb-2 text-xs font-bold text-slate-600">Loss</div>
                  <ResponsiveContainer width="100%" height="90%">
                    <LineChart data={trainingChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                      <Line
                        type="monotone"
                        dataKey="Train Loss"
                        stroke="#047857"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="Val Loss"
                        stroke="#d97706"
                        strokeWidth={2.5}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {tab === 'matrix' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Confusion Matrix ({MODEL_LABELS[activeModel] || activeModel})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Rows = Actual class · Columns = Predicted class
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {Object.keys(models).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveModel(key)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        activeModel === key
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {MODEL_LABELS[key] || key}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-center text-xs">
                  <thead>
                    <tr>
                      <th className="p-2 text-left font-bold text-slate-500">Actual \ Pred</th>
                      {classes.map((c) => (
                        <th key={c} className="p-2 font-bold capitalize text-slate-700">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <td className="p-2 text-left font-bold capitalize text-slate-700">
                          {classes[rIdx]}
                        </td>
                        {row.map((val, cIdx) => {
                          const intensity = val / maxMatrixVal
                          const isDiag = rIdx === cIdx
                          return (
                            <td key={cIdx} className="p-1">
                              <div
                                className={`flex h-11 items-center justify-center rounded-lg font-semibold ${
                                  isDiag ? 'ring-1 ring-emerald-700/30' : ''
                                }`}
                                style={{
                                  backgroundColor: isDiag
                                    ? `rgba(4, 120, 87, ${0.15 + intensity * 0.75})`
                                    : `rgba(100, 116, 139, ${intensity * 0.35})`,
                                  color: isDiag && intensity > 0.45 ? '#ffffff' : '#0f172a',
                                }}
                              >
                                {val}
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
