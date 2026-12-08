import { useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import HomeView from './components/HomeView'
import ClassifyView from './components/ClassifyView'
import GuideView from './components/GuideView'

export default function App() {
  const [page, setPage] = useState('home')
  const [apiOnline, setApiOnline] = useState(false)
  const [quickSample, setQuickSample] = useState(null)

  useEffect(() => {
    const checkHealth = () => {
      fetch('/api/health')
        .then((r) => setApiOnline(r.ok))
        .catch(() => setApiOnline(false))
    }
    checkHealth()
    const id = setInterval(checkHealth, 8000)
    return () => clearInterval(id)
  }, [])

  const handleNavigate = (nextPage) => {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleQuickTestSample = (sampleKey) => {
    setQuickSample(sampleKey)
    setPage('classify')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#fafbf9] text-[#0f2419]">
      <Navbar page={page} onNavigate={handleNavigate} apiOnline={apiOnline} />

      <main className="flex-1">
        {page === 'home' && (
          <HomeView
            onNavigate={handleNavigate}
            onQuickTestSample={handleQuickTestSample}
          />
        )}
        {page === 'classify' && (
          <ClassifyView
            onNavigate={handleNavigate}
            initialSample={quickSample}
            onClearInitialSample={() => setQuickSample(null)}
          />
        )}
        {page === 'guide' && <GuideView onNavigate={handleNavigate} />}
      </main>

      <footer className="border-t border-[#e6ebe7] bg-white py-5">
        <div className="mx-auto flex w-full max-w-[1600px] flex-col items-center justify-between gap-2 px-5 text-[11px] text-[#64786d] sm:flex-row sm:px-8 lg:px-12">
          <div>
            <strong className="font-bold text-[#0f2419]">EcoSortAI</strong> · Smart Waste
            Recognition. Responsible Disposal.
          </div>
          <div>Check your local sorting rules.</div>
        </div>
      </footer>
    </div>
  )
}
