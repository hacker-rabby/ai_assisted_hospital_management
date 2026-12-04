import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import {
  Activity,
  ChevronRight,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { HelixScene } from '@/components/helix/HelixScene'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'

gsap.registerPlugin(ScrollTrigger)

interface StageCopy {
  id: number
  headline: string
  subtext: string
  cta: string
  align: 'bottom-left' | 'bottom-right' | 'center-right'
}

const STAGES: StageCopy[] = [
  {
    id: 0,
    headline: 'Intelligent care,\norchestrated in\nreal time.',
    subtext:
      'Unify patient intake, live bed telemetry, clinical records, and AI chart summaries in one hospital platform.',
    cta: 'Request Demo',
    align: 'bottom-left',
  },
  {
    id: 1,
    headline: 'How does AI transform\npatient flow?',
    subtext:
      'Spring AI distills complex medical notes, explains diagnostic terms, and highlights ward capacity bottlenecks.',
    cta: 'Explore AI Triage',
    align: 'bottom-right',
  },
  {
    id: 2,
    headline: 'Zero friction between\ndiagnostics\nand beds.',
    subtext:
      'Every appointment, prescription, and ICU transfer stays synchronized across physicians, reception, and administration.',
    cta: 'View Architecture',
    align: 'center-right',
  },
  {
    id: 3,
    headline: 'Ready to modernize\nclinical operations?',
    subtext:
      'Launch the interactive Wardline Hospital OS sandbox or sign in with your hospital role credentials.',
    cta: 'Launch Sandbox',
    align: 'bottom-left',
  },
]

function stageForProgress(p: number): number {
  if (p < 0.25) return 0
  if (p < 0.55) return 1
  if (p < 0.80) return 2
  return 3
}

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    )
  } catch {
    return false
  }
}

function StaticHelixFallback() {
  return (
    <svg
      viewBox="0 0 1200 800"
      className="h-full w-full opacity-75"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="strandGlow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.85" />
          <stop offset="50%" stopColor="#0d1524" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFB020" stopOpacity="0.85" />
        </linearGradient>
      </defs>
      <path
        d="M -40 80 C 260 220, 440 420, 740 500 C 980 560, 1100 680, 1260 760"
        fill="none"
        stroke="url(#strandGlow)"
        strokeWidth="12"
      />
      <path
        d="M 80 -30 C 300 260, 520 260, 720 520 C 890 710, 1060 740, 1240 820"
        fill="none"
        stroke="#0d1524"
        strokeWidth="12"
      />
      {[0.18, 0.3, 0.42, 0.54, 0.66, 0.78].map((t, idx) => {
        const x1 = 120 + idx * 175
        const y1 = 120 + idx * 105
        const x2 = x1 + 90
        const y2 = y1 - 70
        const mx = (x1 + x2) / 2
        const my = (y1 + y2) / 2
        return (
          <g key={t}>
            <line
              x1={x1}
              y1={y1}
              x2={mx - 6}
              y2={my + 4}
              stroke="#1e293b"
              strokeWidth="8"
            />
            <line
              x1={mx + 6}
              y1={my - 4}
              x2={x2}
              y2={y2}
              stroke="#1e293b"
              strokeWidth="8"
            />
            <circle cx={mx} cy={my} r="7" fill="none" stroke="#FFB020" strokeWidth="2.5" />
          </g>
        )
      })}
    </svg>
  )
}

export function HomePage() {
  const navigate = useNavigate()
  const { user, enterPreview } = useAuth()

  const containerRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const scrollProgressRef = useRef(0)
  const mouseRef = useRef({ x: 0, y: 0 })

  const [activeStage, setActiveStage] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const [demoOpen, setDemoOpen] = useState(false)
  const [videoOpen, setVideoOpen] = useState(false)
  const [archOpen, setArchOpen] = useState(false)

  const [demoName, setDemoName] = useState('')
  const [demoHospital, setDemoHospital] = useState('')
  const [demoEmail, setDemoEmail] = useState('')

  const [use3D] = useState(() => {
    if (typeof window === 'undefined') return false
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const lowCores =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 2
    return !reduced && !lowCores && canUseWebGL()
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
    })
    lenisRef.current = lenis

    const onLenisScroll = () => {
      ScrollTrigger.update()
    }
    lenis.on('scroll', onLenisScroll)

    const tick = (time: number) => {
      lenis.raf(time * 1000)
    }
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)

    const st = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        scrollProgressRef.current = self.progress
        const nextStage = stageForProgress(self.progress)
        setActiveStage((prev) => (prev === nextStage ? prev : nextStage))
      },
    })

    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouseRef.current.y = -(e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

    return () => {
      window.removeEventListener('mousemove', handleMouseMove)
      st.kill()
      gsap.ticker.remove(tick)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  function launchSandbox(targetPath = '/overview') {
    if (!user) {
      enterPreview('ADMIN')
    }
    navigate(targetPath)
  }

  function handleStageCta(stageId: number) {
    if (stageId === 0) {
      setDemoOpen(true)
    } else if (stageId === 1) {
      launchSandbox('/assistant')
    } else if (stageId === 2) {
      setArchOpen(true)
    } else {
      launchSandbox('/overview')
    }
  }

  function handleDemoSubmit(e: FormEvent) {
    e.preventDefault()
    toast.success(`Demo request received for ${demoHospital || demoName}.`)
    setDemoName('')
    setDemoHospital('')
    setDemoEmail('')
    setDemoOpen(false)
  }

  function scrollToStage(stageIndex: number) {
    const targets = [0, 0.35, 0.65, 0.95]
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    const y = maxScroll * targets[stageIndex]
    if (lenisRef.current) {
      lenisRef.current.scrollTo(y)
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  return (
    <div
      ref={containerRef}
      className="aegis-radial-bg font-jakarta relative h-[400vh] w-full text-[#F8FAFC]"
    >
      {/* Fixed Full-Viewport 3D WebGL / Fallback Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {use3D ? (
          <HelixScene scrollProgressRef={scrollProgressRef} mouseRef={mouseRef} />
        ) : (
          <StaticHelixFallback />
        )}
      </div>

      {/* Fixed Minimal Top Navbar */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between px-6 py-6 md:px-10">
        <div className="w-16" aria-hidden="true" />

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="AegisMed AI Home"
          className="pointer-events-auto flex size-7 items-center justify-center bg-white text-xs font-bold tracking-tight text-[#020612] shadow-sm transition-opacity hover:opacity-90"
        >
          A
        </button>

        <div className="flex w-16 justify-end">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="pointer-events-auto text-xs font-medium tracking-wide text-[#00E5FF] transition-opacity hover:opacity-80"
          >
            menu
          </button>
        </div>
      </header>

      {/* Top-Right Circular Frosted-Glass Watch Video Button (Stage 1) */}
      <div
        className={`pointer-events-none fixed top-24 right-8 z-20 transition-all duration-700 md:top-28 md:right-20 ${
          activeStage === 0 ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setVideoOpen(true)}
          className={`group flex items-center gap-4 ${
            activeStage === 0 ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <span className="flex size-16 items-center justify-center rounded-full border border-white/15 bg-white/10 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
            <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#020612] shadow-md">
              <Play className="ml-0.5 size-3.5 fill-current" />
            </span>
          </span>
          <span className="text-xs font-normal tracking-wide text-slate-300 group-hover:text-white">
            Watch video
          </span>
        </button>
      </div>

      {/* Fixed Stage Typography Overlay with Clip-Mask Transitions */}
      <div className="pointer-events-none fixed inset-0 z-20">
        {STAGES.map((stage) => {
          const isActive = activeStage === stage.id
          const posClass =
            stage.align === 'bottom-left'
              ? 'bottom-12 left-6 md:bottom-16 md:left-16'
              : stage.align === 'bottom-right'
                ? 'right-6 bottom-12 md:right-16 md:bottom-16'
                : 'top-1/2 right-6 -translate-y-1/2 md:right-20'

          return (
            <section
              key={stage.id}
              aria-hidden={!isActive}
              className={`absolute max-w-md ${posClass}`}
            >
              <div className="overflow-hidden">
                <h1
                  className={`whitespace-pre-line text-3xl leading-[1.14] font-light tracking-tight text-[#F8FAFC] transition-all duration-700 ease-out md:text-[2.45rem] ${
                    isActive
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-full opacity-0'
                  }`}
                >
                  {stage.headline}
                </h1>
              </div>

              <div className="mt-4 overflow-hidden">
                <p
                  className={`max-w-xs text-xs leading-relaxed text-[#94A3B8] transition-all delay-75 duration-700 ease-out md:text-[13px] ${
                    isActive
                      ? 'translate-y-0 opacity-100'
                      : 'translate-y-full opacity-0'
                  }`}
                >
                  {stage.subtext}
                </p>
              </div>

              <div className="mt-6 overflow-hidden">
                <button
                  type="button"
                  onClick={() => handleStageCta(stage.id)}
                  className={`inline-flex items-center gap-2 text-xs font-medium tracking-wide text-[#F8FAFC] transition-all delay-150 duration-700 ease-out hover:text-[#00E5FF] ${
                    isActive
                      ? 'pointer-events-auto translate-y-0 opacity-100'
                      : 'pointer-events-none translate-y-full opacity-0'
                  }`}
                >
                  <ChevronRight className="size-3.5 text-[#00E5FF]" />
                  <span>{stage.cta}</span>
                </button>
              </div>
            </section>
          )
        })}

        {/* Subtle Vertical Stage Progress Indicator */}
        <div
          className="pointer-events-auto fixed top-1/2 left-4 hidden -translate-y-1/2 flex-col gap-2.5 md:flex"
          aria-label="Scroll stages"
        >
          {STAGES.map((stage) => (
            <button
              key={stage.id}
              type="button"
              onClick={() => scrollToStage(stage.id)}
              aria-label={`Jump to stage ${stage.id + 1}`}
              className={`h-5 w-[2px] transition-all ${
                activeStage === stage.id
                  ? 'bg-[#00E5FF]'
                  : 'bg-white/20 hover:bg-white/45'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Fullscreen Frosted Navigation Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#020612]/90 px-8 py-8 text-[#F8FAFC] backdrop-blur-xl md:px-16">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium tracking-[0.2em] text-[#00E5FF] uppercase">
              AegisMed AI · Hospital OS
            </span>
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
            >
              <span>close</span>
              <X className="size-4" />
            </button>
          </div>

          <nav className="grid max-w-3xl grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="text-xs uppercase tracking-widest text-slate-500">
                Story Stages
              </div>
              {['01 · Real-Time Orchestration', '02 · AI Patient Flow', '03 · Diagnostics & Beds', '04 · Clinical Sandbox'].map(
                (label, idx) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false)
                      scrollToStage(idx)
                    }}
                    className="block text-left text-lg font-light text-slate-200 transition-colors hover:text-[#00E5FF]"
                  >
                    {label}
                  </button>
                )
              )}
            </div>

            <div className="space-y-4">
              <div className="text-xs uppercase tracking-widest text-slate-500">
                Clinical Platform
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  launchSandbox('/overview')
                }}
                className="block text-left text-lg font-light text-white transition-colors hover:text-[#FFB020]"
              >
                Launch Hospital Overview →
              </button>
              <Link
                to="/login"
                onClick={() => setMenuOpen(false)}
                className="block text-lg font-light text-slate-300 transition-colors hover:text-white"
              >
                Staff &amp; Patient Sign In
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  launchSandbox('/patients')
                }}
                className="block text-left text-lg font-light text-slate-300 transition-colors hover:text-white"
              >
                Patients &amp; Medical Records
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false)
                  launchSandbox('/appointments')
                }}
                className="block text-left text-lg font-light text-slate-300 transition-colors hover:text-white"
              >
                Schedule &amp; Triage
              </button>
            </div>
          </nav>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-xs text-slate-400">
            <span>Spring Boot · React · Spring AI</span>
            <span>Scroll to explore the 3D helix choreography</span>
          </div>
        </div>
      )}

      {/* Request Demo Modal */}
      <Dialog open={demoOpen} onOpenChange={setDemoOpen}>
        <DialogContent className="border-slate-800 bg-[#071630] text-slate-100 sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Request AegisMed AI Demo</DialogTitle>
            <DialogDescription className="text-slate-400">
              Schedule a walkthrough or jump straight into the live sandbox preview.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDemoSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="demo-name" className="text-slate-300">
                Full name
              </Label>
              <Input
                id="demo-name"
                required
                placeholder="Dr. Nadia Rahman"
                value={demoName}
                onChange={(e) => setDemoName(e.target.value)}
                className="border-slate-700 bg-[#040d1e] text-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="demo-hospital" className="text-slate-300">
                Hospital / Clinic
              </Label>
              <Input
                id="demo-hospital"
                required
                placeholder="Metro General Hospital"
                value={demoHospital}
                onChange={(e) => setDemoHospital(e.target.value)}
                className="border-slate-700 bg-[#040d1e] text-white"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="demo-email" className="text-slate-300">
                Work email
              </Label>
              <Input
                id="demo-email"
                type="email"
                required
                placeholder="director@hospital.org"
                value={demoEmail}
                onChange={(e) => setDemoEmail(e.target.value)}
                className="border-slate-700 bg-[#040d1e] text-white"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setDemoOpen(false)
                  launchSandbox('/overview')
                }}
                className="border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800"
              >
                Open Sandbox Instead
              </Button>
              <Button type="submit" className="bg-[#00E5FF] text-[#020612] hover:bg-[#00E5FF]/90">
                Submit Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Watch Video Walkthrough Modal */}
      <Dialog open={videoOpen} onOpenChange={setVideoOpen}>
        <DialogContent className="border-slate-800 bg-[#071630] text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-white">AegisMed AI — Platform Briefing</DialogTitle>
            <DialogDescription className="text-slate-400">
              How clinical intake, Spring AI document summaries, and ward bed routing work together.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs text-slate-300">
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#040d1e] p-3">
              <Activity className="mt-0.5 size-4 shrink-0 text-[#00E5FF]" />
              <div>
                <div className="font-medium text-white">1. Real-Time Ward &amp; ICU Telemetry</div>
                <p className="mt-0.5 text-slate-400">
                  Track patient admissions, 30-minute consultation slots, and ICU bed availability in one view.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#040d1e] p-3">
              <Sparkles className="mt-0.5 size-4 shrink-0 text-[#FFB020]" />
              <div>
                <div className="font-medium text-white">2. Spring AI Medical Explanations</div>
                <p className="mt-0.5 text-slate-400">
                  Summarize authorized records and translate diagnostic terms into clear language for patients.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#040d1e] p-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-400" />
              <div>
                <div className="font-medium text-white">3. Strict Role-Based Access Control</div>
                <p className="mt-0.5 text-slate-400">
                  Separate views and permissions for Administrators, Doctors, Receptionists, and Patients.
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                setVideoOpen(false)
                launchSandbox('/overview')
              }}
              className="bg-white text-[#020612] hover:bg-slate-200"
            >
              Launch Live Console
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* System Architecture Modal */}
      <Dialog open={archOpen} onOpenChange={setArchOpen}>
        <DialogContent className="border-slate-800 bg-[#071630] text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-white">
              <Layers className="size-4 text-[#FFB020]" />
              <span>AegisMed AI Architecture</span>
            </DialogTitle>
            <DialogDescription className="text-slate-400">
              End-to-end stack connecting clinical UI, Spring Boot REST APIs, and Spring AI.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2.5 text-xs text-slate-300">
            <div className="rounded-xl border border-slate-800 bg-[#040d1e] p-3">
              <span className="font-semibold text-[#00E5FF]">Frontend Layer</span> — React 19,
              TypeScript, Tailwind CSS v4, Three.js WebGL scrollytelling, and role-scoped Hospital OS views.
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#040d1e] p-3">
              <span className="font-semibold text-[#FFB020]">Core Java Backend</span> — Spring Boot 4,
              Spring Security RBAC (`ADMIN`, `DOCTOR`, `RECEPTIONIST`, `PATIENT`), JPA/Hibernate &amp; MySQL.
            </div>
            <div className="rounded-xl border border-slate-800 bg-[#040d1e] p-3">
              <span className="font-semibold text-emerald-400">Spring AI Layer</span> — Document
              summarization, plain-language lab explanations, and RAG hospital policy search.
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                setArchOpen(false)
                launchSandbox('/departments')
              }}
              className="bg-[#FFB020] text-[#020612] hover:bg-[#FFB020]/90"
            >
              Inspect Facilities &amp; Wards
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
