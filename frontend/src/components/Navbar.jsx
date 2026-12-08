import { Leaf } from 'lucide-react'

export default function Navbar({ page, onNavigate, apiOnline }) {
  const isHero = page === 'home'
  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'classify', label: 'Waste Classification' },
    { id: 'guide', label: 'Recycling Guide' },
  ]

  return (
    <header
      className={`z-50 transition-colors ${
        isHero
          ? 'absolute top-0 left-0 right-0 bg-gradient-to-b from-black/50 to-transparent text-white'
          : 'sticky top-0 bg-[#0b291c] text-white shadow-sm'
      }`}
    >
      <div className="mx-auto flex h-16 w-full items-center justify-between px-6 sm:px-10 lg:px-16">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#064e3b] transition-transform group-hover:scale-105">
            <Leaf className="h-4 w-4" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-white">
            EcoSortAI
          </span>
        </button>

        {/* Centered Navigation */}
        <nav className="hidden md:flex h-full items-center gap-8">
          {navItems.map((item) => {
            const isActive = page === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative flex h-full items-center text-sm transition-colors cursor-pointer ${
                  isActive ? 'font-semibold text-white' : 'font-medium text-white/75 hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-white" />
                )}
              </button>
            )
          })}
        </nav>

        {/* Right CTA + Live indicator */}
        <div className="flex items-center gap-4">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-white/85">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                apiOnline ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            {apiOnline ? 'Live' : 'Offline'}
          </span>

          <button
            type="button"
            onClick={() => onNavigate('classify')}
            className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#0f2419] shadow-sm transition hover:bg-white/90 active:scale-[0.98] cursor-pointer"
          >
            Try Classifier
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <div
        className={`flex md:hidden border-t px-4 ${
          isHero ? 'border-white/15 bg-black/30 backdrop-blur-md' : 'border-[#e6ebe7] bg-white'
        }`}
      >
        {navItems.map((item) => {
          const isActive = page === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex-1 py-2.5 text-center text-xs transition ${
                isHero
                  ? isActive
                    ? 'border-b-2 border-white font-semibold text-white'
                    : 'font-medium text-white/70'
                  : isActive
                    ? 'border-b-2 border-[#064e3b] font-semibold text-[#064e3b]'
                    : 'font-medium text-[#52665a]'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </header>
  )
}
