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
import { ChevronRight, ArrowRight, ShieldCheck, FlaskConical } from 'lucide-react'

const MODEL_META = {
  custom_cnn: { num: '01', label: 'Custom CNN', badgeBg: 'bg-emerald-100 text-emerald-800' },
  resnet18: { num: '02', label: 'ResNet-18', badgeBg: 'bg-sky-100 text-sky-800' },
  densenet121: { num: '03', label: 'DenseNet-121', badgeBg: 'bg-amber-100 text-amber-800' },
}

export default function ModelsView({ onNavigate }) {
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

  const evaluation = data?.evaluation
  const histories = data?.histories
  const models = evaluation?.models || {}
  const classes = evaluation?.classes || []
  const bestKey = evaluation?.best_accuracy_model || 'densenet121'

  const orderedKeys = ['custom_cnn', 'resnet18', 'densenet121'].filter((k) => models[k])

  const comparisonChartData = orderedKeys.map((key) => ({
    name: MODEL_META[key]?.label || key,
    Accuracy: models[key].accuracy,
    Precision: models[key].precision_macro,
    Recall: models[key].recall_macro,
    'F1 Score': models[key].f1_macro,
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
    <div className="animate-fade-up mx-auto w-full max-w-[1600px] px-5 py-8 sm:px-8 lg:px-12">
      {/* Breadcrumb */}
      <div className="mb-6 flex items-center gap-1.5 text-xs text-[#64786d]">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="hover:text-[#064e3b] cursor-pointer"
        >
          Home
        </button>
        <ChevronRight className="h-3 w-3" />
        <span className="font-medium text-[#0f2419]">Model comparison</span>
      </div>

      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#064e3b]">
            The research, without the guesswork
          </div>
          <h1 className="font-display mt-1.5 text-3xl font-extrabold tracking-tight text-[#064e3b] sm:text-4xl">
            Model comparison
          </h1>
          <p className="mt-2 text-sm text-[#52665a]">
            Three architectures, evaluated on the same 600-image held-out test set.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('classify')}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#d4e0d8] bg-white px-4 py-2 text-xs font-semibold text-[#0f2419] shadow-2xs transition hover:bg-[#f2f7f4] cursor-pointer"
        >
          Go to waste classification
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Summary Banner (like reference card) */}
      <div className="mb-8 flex items-start gap-4 rounded-xl border border-[#e6ebe7] bg-white p-5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e3ede6] text-[#064e3b]">
          <FlaskConical className="h-4 w-4" />
        </div>
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#064e3b]">
            Held-out test evaluation
          </div>
          <div className="font-display mt-0.5 text-base font-extrabold text-[#0f2419]">
            {models[bestKey]
              ? `${MODEL_META[bestKey]?.label || bestKey} leads with ${models[bestKey].accuracy}% accuracy and ${models[bestKey].f1_macro}% macro F1.`
              : 'Loading evaluation metrics...'}
          </div>
        </div>
      </div>

      {/* Editorial Numbered Table */}
      <div className="mb-8 overflow-x-auto rounded-xl border border-[#e6ebe7] bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#edf1ee] text-[10px] font-bold uppercase tracking-[0.12em] text-[#64786d]">
              <th className="px-5 py-3.5">Model</th>
              <th className="px-4 py-3.5">Accuracy</th>
              <th className="px-4 py-3.5">Precision</th>
              <th className="px-4 py-3.5">Recall</th>
              <th className="px-4 py-3.5">F1 Score</th>
              <th className="px-5 py-3.5 text-right">Inference</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#edf1ee]">
            {orderedKeys.map((key) => {
              const m = models[key]
              const meta = MODEL_META[key] || { num: '•', label: key, badgeBg: 'bg-slate-100' }
              const isBest = key === bestKey
              return (
                <tr key={key} className="hover:bg-[#fafbf9] transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${meta.badgeBg}`}
                      >
                        {meta.num}
                      </span>
                      <div>
                        <span className="font-bold text-[#0f2419]">{meta.label}</span>
                        {isBest && (
                          <span className="ml-2 rounded-full bg-[#e3ede6] px-2 py-0.5 text-[10px] font-bold text-[#064e3b]">
                            Top Model
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-semibold text-[#0f2419]">{m.accuracy}%</td>
                  <td className="px-4 py-4 text-[#52665a]">{m.precision_macro}%</td>
                  <td className="px-4 py-4 text-[#52665a]">{m.recall_macro}%</td>
                  <td className="px-4 py-4 text-[#52665a]">{m.f1_macro}%</td>
                  <td className="px-5 py-4 text-right text-xs font-medium text-[#52665a]">
                    {m.inference_time_ms} ms
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Interactive Charts Section */}
      {orderedKeys.length > 0 && (
        <div className="rounded-xl border border-[#e6ebe7] bg-white p-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#edf1ee] pb-4">
            <div className="flex gap-2">
              {[
                { id: 'comparison', label: 'Metric Comparison' },
                { id: 'training', label: 'Training Curves' },
                { id: 'matrix', label: 'Confusion Matrix' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    tab === t.id
                      ? 'bg-[#064e3b] text-white'
                      : 'bg-[#f4f7f5] text-[#52665a] hover:text-[#0f2419]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab !== 'comparison' && (
              <div className="flex gap-1.5">
                {orderedKeys.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveModel(key)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      activeModel === key
                        ? 'bg-[#e3ede6] text-[#064e3b]'
                        : 'text-[#64786d] hover:bg-slate-100'
                    }`}
                  >
                    {MODEL_META[key]?.label || key}
                  </button>
                ))}
              </div>
            )}
          </div>

          {tab === 'comparison' && (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonChartData} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e6ebe7" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#0f2419' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64786d' }} unit="%" />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '10px',
                      border: '1px solid #e6ebe7',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Accuracy" fill="#064e3b" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="Precision" fill="#0d9488" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="Recall" fill="#3b82f6" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="F1 Score" fill="#64748b" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {tab === 'training' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="h-64">
                <div className="mb-2 text-xs font-bold text-[#52665a]">Accuracy (%)</div>
                <ResponsiveContainer width="100%" height="90%">
                  <LineChart data={trainingChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6ebe7" />
                    <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      type="monotone"
                      dataKey="Train Acc"
                      stroke="#064e3b"
                      strokeWidth={2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Val Acc"
                      stroke="#0284c7"
                      strokeWidth={2}
                      dot={{ r: 3.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="h-64">
                <div className="mb-2 text-xs font-bold text-[#52665a]">Loss</div>
                <ResponsiveContainer width="100%" height="90%">
                  <LineChart data={trainingChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e6ebe7" />
                    <XAxis dataKey="epoch" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      type="monotone"
                      dataKey="Train Loss"
                      stroke="#064e3b"
                      strokeWidth={2}
                      dot={{ r: 3.5 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Val Loss"
                      stroke="#d97706"
                      strokeWidth={2}
                      dot={{ r: 3.5 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {tab === 'matrix' && (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center text-xs">
                <thead>
                  <tr>
                    <th className="p-2 text-left font-bold text-[#64786d]">Actual \ Pred</th>
                    {classes.map((c) => (
                      <th key={c} className="p-2 font-bold capitalize text-[#0f2419]">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td className="p-2 text-left font-bold capitalize text-[#0f2419]">
                        {classes[rIdx]}
                      </td>
                      {row.map((val, cIdx) => {
                        const intensity = val / maxMatrixVal
                        const isDiag = rIdx === cIdx
                        return (
                          <td key={cIdx} className="p-1">
                            <div
                              className="flex h-10 items-center justify-center rounded-md font-semibold"
                              style={{
                                backgroundColor: isDiag
                                  ? `rgba(6, 78, 59, ${0.15 + intensity * 0.78})`
                                  : `rgba(100, 116, 139, ${intensity * 0.3})`,
                                color: isDiag && intensity > 0.45 ? '#ffffff' : '#0f2419',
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
          )}
        </div>
      )}

    </div>
  )
}
