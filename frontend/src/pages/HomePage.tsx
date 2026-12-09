
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { ChevronRight } from 'lucide-react'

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
import { useAuth } from '@/context/AuthContext'

gsap.registerPlugin(ScrollTrigger)

const STAGES = [
  {
    id: 0,
    number: '01',
    eyebrow: 'THE NEXT GENERATION OF CARE',
    title: 'Intelligent care, orchestrated in real time.',
    description:
      'A connected hospital experience designed to bring patients, clinicians, and operations together.',
    cta: 'Explore Hospital OS',
  },
  {
    id: 1,
    number: '02',
    eyebrow: 'AI-ASSISTED PATIENT FLOW',
    title: 'Less friction. More focus on patients.',
    description:
      'Connect clinical workflows and patient information through one intelligent platform.',
    cta: 'Explore AI Triage',
  },
  {
    id: 2,
    number: '03',
    eyebrow: 'CONNECTED CLINICAL OPERATIONS',
    title: 'Clarity across every department.',
    description:
      'Bring diagnostics, departments, and hospital operations into a coordinated experience.',
    cta: 'View Architecture',
  },
  {
    id: 3,
    number: '04',
    eyebrow: 'A BETTER WAY FORWARD',
    title: 'Ready to modernize clinical operations?',
    description:
      'Explore a unified hospital management experience built around connected care.',
    cta: 'Launch Overview',
  },
]

export default function HomePage() {
  const navigate = useNavigate()
  const { user, enterPreview } = useAuth()

  const containerRef = useRef<HTMLDivElement>(null)
  const smoothScrollRef = useRef<Lenis | null>(null)

  const scrollProgressRef = useRef(0)
  const mouseRef = useRef({ x: 0, y: 0 })

  const [activeStage, setActiveStage] = useState(0)
  const [architectureOpen, setArchitectureOpen] = useState(false)

  const isLoggedIn = Boolean(user)

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      smoothWheel: true,
    })

    smoothScrollRef.current = lenis

    lenis.on('scroll', ScrollTrigger.update)

    const ticker = (time: number) => {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(ticker)
    gsap.ticker.lagSmoothing(0)

    const context = gsap.context(() => {
      const stageElements = gsap.utils.toArray<HTMLElement>('.home-stage')

      stageElements.forEach((stage, index) => {
        ScrollTrigger.create({
          trigger: stage,
          start: 'top center',
          end: 'bottom center',
          onEnter: () => setActiveStage(index),
          onEnterBack: () => setActiveStage(index),
        })

        gsap.fromTo(
          stage.querySelectorAll('.stage-content'),
          {
            opacity: 0,
            y: 40,
          },
          {
            opacity: 1,
            y: 0,
            duration: 1,
            stagger: 0.15,
            scrollTrigger: {
              trigger: stage,
              start: 'top 70%',
              toggleActions: 'play none none reverse',
            },
          },
        )
      })
    }, containerRef)

    return () => {
      context.revert()
      lenis.destroy()
      gsap.ticker.remove(ticker)
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
      smoothScrollRef.current = null
    }
  }, [])

  const launchOverview = () => {
    if (!user) {
      enterPreview('ADMIN')
    }

    navigate('/overview')
  }

  const handleStageCta = (stageId: number) => {
    if (!isLoggedIn && stageId !== 0) return

    switch (stageId) {
      case 0:
        launchOverview()
        break

      case 1:
        navigate('/assistant')
        break

      case 2:
        setArchitectureOpen(true)
        break

      case 3:
        navigate('/overview')
        break

      default:
        break
    }
  }

  const scrollToStage = (stageId: number) => {
    const target = document.getElementById(`stage-${stageId}`)

    if (target) {
      smoothScrollRef.current?.scrollTo(target)
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative min-h-screen overflow-hidden bg-[#05080d] text-white"
    >
      {/* Background */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(20,184,166,0.12),transparent_45%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(5,8,13,0.2),#05080d)]" />
      </div>

      {/* Navbar */}
      <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#05080d]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-10">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-400/30 bg-teal-400/10">
              <span className="text-lg font-bold text-teal-300">W</span>
            </div>

            <div>
              <p className="text-lg font-semibold tracking-wide">WARDLINE</p>
              <p className="text-[9px] tracking-[0.3em] text-teal-300/70">
                HOSPITAL MANAGEMENT
              </p>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            {isLoggedIn ? (
              <Button
                onClick={() => navigate('/overview')}
                className="rounded-full bg-teal-400 px-6 text-sm font-semibold text-slate-950 hover:bg-teal-300"
              >
                Overview
              </Button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:text-white"
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="rounded-full bg-teal-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-300"
                >
                  Sign Up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10">
        {STAGES.map((stage) => {
          const isDisabled = !isLoggedIn && stage.id !== 0

          return (
            <section
              key={stage.id}
              id={`stage-${stage.id}`}
              className="home-stage relative flex min-h-screen items-center overflow-hidden px-6 pb-20 pt-28 lg:px-10"
            >
              <div className="mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-2">
                <div className="relative z-20 max-w-2xl">
                  <div className="stage-content mb-8 flex items-center gap-4">
                    <span className="text-sm font-semibold tracking-[0.3em] text-teal-300">
                      {stage.number}
                    </span>

                    <div className="h-px w-12 bg-teal-400/50" />

                    <span className="text-xs font-medium tracking-[0.25em] text-slate-400">
                      {stage.eyebrow}
                    </span>
                  </div>

                  <h1 className="stage-content text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
                    {stage.title}
                  </h1>

                  <p className="stage-content mt-8 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
                    {stage.description}
                  </p>

                  <div className="stage-content mt-10">
                    <Button
                      disabled={isDisabled}
                      onClick={() => handleStageCta(stage.id)}
                      className="group h-12 rounded-full bg-teal-400 px-7 font-semibold text-slate-950 transition hover:bg-teal-300 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      {stage.cta}
                      <ChevronRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </Button>

                    {isDisabled && (
                      <p className="mt-3 text-xs text-slate-500">
                        Login to access this feature.
                      </p>
                    )}
                  </div>
                </div>

                <div className="relative flex h-[420px] items-center justify-center lg:h-[600px]">
                  {stage.id === 0 && (
                    <HelixScene
                      scrollProgressRef={scrollProgressRef}
                      mouseRef={mouseRef}
                    />
                  )}

                  {stage.id === 1 && (
                    <div className="relative w-full max-w-md rounded-3xl border border-teal-400/20 bg-white/[0.03] p-8 shadow-2xl shadow-teal-950/20">
                      <div className="mb-8 flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-300">
                          Patient Flow
                        </span>

                        <span className="rounded-full bg-teal-400/10 px-3 py-1 text-xs text-teal-300">
                          AI Assisted
                        </span>
                      </div>

                      <div className="space-y-4">
                        {[
                          'Patient registration',
                          'Initial assessment',
                          'Clinical review',
                        ].map((item, index) => (
                          <div
                            key={item}
                            className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4"
                          >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-400/10 text-sm text-teal-300">
                              0{index + 1}
                            </span>

                            <span className="text-sm text-slate-300">
                              {item}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {stage.id === 2 && (
                    <div className="grid w-full max-w-md grid-cols-2 gap-4">
                      {[
                        'Departments',
                        'Appointments',
                        'Medical Records',
                        'Prescriptions',
                      ].map((item) => (
                        <div
                          key={item}
                          className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
                        >
                          <div className="mb-5 h-2 w-10 rounded-full bg-teal-400/60" />
                          <p className="text-sm font-medium text-slate-300">
                            {item}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {stage.id === 3 && (
                    <div className="w-full max-w-md rounded-3xl border border-teal-400/20 bg-teal-400/[0.04] p-8">
                      <p className="text-xs tracking-[0.25em] text-teal-300">
                        WARDLINE HMS
                      </p>

                      <p className="mt-5 text-3xl font-semibold leading-tight">
                        One platform.
                        <br />
                        Connected care.
                      </p>

                      <div className="mt-8 h-px bg-white/10" />

                      <p className="mt-5 text-sm leading-7 text-slate-400">
                        A unified workspace for hospital teams and patient
                        care.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )
        })}
      </main>

      {/* Scroll progress */}
      <div className="fixed bottom-8 right-8 z-40 flex flex-col items-center gap-3">
        {STAGES.map((stage) => (
          <button
            key={stage.id}
            type="button"
            aria-label={`Go to section ${stage.number}`}
            onClick={() => scrollToStage(stage.id)}
            className={`h-2 rounded-full transition-all duration-300 ${
              activeStage === stage.id
                ? 'w-8 bg-teal-300'
                : 'w-2 bg-white/30 hover:bg-white/60'
            }`}
          />
        ))}
      </div>

      {/* Architecture dialog */}
      <Dialog open={architectureOpen} onOpenChange={setArchitectureOpen}>
        <DialogContent className="border-white/10 bg-[#0b111a] text-white sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-xl">
              Platform Architecture
            </DialogTitle>

            <DialogDescription className="text-slate-400">
              The technologies behind Wardline Hospital Management System.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {[
              ['Frontend', 'React, TypeScript, Vite'],
              ['Backend', 'Java, Spring Boot, Spring Security'],
              ['Database', 'MySQL / TiDB'],
              ['AI Integration', 'Spring AI'],
            ].map(([title, description]) => (
              <div
                key={title}
                className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
              >
                <p className="text-sm font-semibold text-teal-300">
                  {title}
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  {description}
                </p>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button
              onClick={() => {
                setArchitectureOpen(false)
                navigate('/overview')
              }}
              className="rounded-full bg-teal-400 text-slate-950 hover:bg-teal-300"
            >
              Go to Overview
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
