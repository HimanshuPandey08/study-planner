"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  ListChecks,
  Menu,
  Palette,
  ShieldCheck,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import { APP_INFO } from "@/lib/constants";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

const FEATURES = [
  {
    title: "Task Management",
    description:
      "Create, edit, prioritize, search, filter, sort, and reschedule study tasks across any date.",
    icon: ListChecks,
    color: "text-[var(--accent-blue)] bg-[var(--accent-blue)]/12",
  },
  {
    title: "Study Planner",
    description:
      "Switch smoothly between Day, Week, and Month views to organize upcoming study sessions.",
    icon: CalendarDays,
    color: "text-[var(--accent-indigo)] bg-[var(--accent-indigo)]/12",
  },
  {
    title: "Subject Organization",
    description:
      "Group coursework under custom color-coded subjects with safe task reassignment when reorganizing.",
    icon: BookOpen,
    color: "text-[var(--accent-purple)] bg-[var(--accent-purple)]/12",
  },
  {
    title: "Productivity Statistics",
    description:
      "Review completion rates, total study time, weekly/monthly trends, and subject breakdowns.",
    icon: BarChart3,
    color: "text-[var(--accent-green)] bg-[var(--accent-green)]/12",
  },
  {
    title: "Daily Goals",
    description:
      "Set a realistic minimum number of completed tasks per day and watch real-time progress update.",
    icon: Target,
    color: "text-[var(--accent-orange)] bg-[var(--accent-orange)]/12",
  },
  {
    title: "Study Streaks",
    description:
      "Track active and longest streaks using accurate local-timezone completion timestamps.",
    icon: Flame,
    color: "text-[var(--accent-pink)] bg-[var(--accent-pink)]/12",
  },
  {
    title: "Calendar Management",
    description:
      "Schedule sessions for today, tomorrow, or any future date and reschedule pending work cleanly.",
    icon: Calendar,
    color: "text-[var(--accent-blue)] bg-[var(--accent-blue)]/12",
  },
  {
    title: "Theme Customization",
    description:
      "Study comfortably day or night with Light, Dark, and System themes synced to your account.",
    icon: Palette,
    color: "text-[var(--accent-indigo)] bg-[var(--accent-indigo)]/12",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Set up your subjects",
    description:
      "Create your private workspace and organize your classes, exams, or skill tracks with custom colors.",
  },
  {
    step: "02",
    title: "Plan your study schedule",
    description:
      "Assign tasks to specific dates, set priorities and estimated durations, and adjust plans on the calendar.",
  },
  {
    step: "03",
    title: "Build consistent streaks",
    description:
      "Complete your daily task goal to earn productive days and monitor long-term study analytics.",
  },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div id="home" className="min-h-screen flex flex-col bg-[var(--background)] text-[var(--text-primary)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[var(--header-bg)] backdrop-blur-xs border-b border-[var(--border-subtle)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="h-9 w-9 rounded-xl bg-[var(--accent-blue)] text-white flex items-center justify-center shadow-xs">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-base font-bold tracking-tight text-[var(--text-primary)]">
              {APP_INFO.name}
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-secondary)]"
          >
            <a href="#home" className="hover:text-[var(--text-primary)] transition-colors">
              Home
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition-colors">
              Features
            </a>
            <a href="#about" className="hover:text-[var(--text-primary)] transition-colors">
              About
            </a>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="h-10 px-4 inline-flex items-center justify-center rounded-xl text-sm font-medium border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] transition-colors"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="h-10 px-4 inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-medium bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white shadow-xs transition-colors"
            >
              <span>Register</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-primary)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--surface)] px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
              >
                Home
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
              >
                Features
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
              >
                About
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="h-10 inline-flex items-center justify-center rounded-xl text-sm font-medium border border-[var(--border-subtle)] bg-[var(--surface-secondary)] text-[var(--text-primary)]"
              >
                Login
              </Link>
              <Link
                href="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="h-10 inline-flex items-center justify-center rounded-xl text-sm font-medium bg-[var(--accent-blue)] text-white"
              >
                Register
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--accent-blue)]/12 border border-[var(--accent-blue)]/25 text-xs font-semibold text-[var(--accent-blue)]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Personal Study Workspace</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[var(--text-primary)] leading-[1.12]">
                Plan Smarter.{" "}
                <span className="text-[var(--accent-blue)]">Study Better.</span>{" "}
                Achieve More.
              </h1>

              <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-xl">
                Your personal study workspace to organize tasks, manage subjects,
                track consistency and build better study habits.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="h-11 px-6 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white shadow-sm transition-colors"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="h-11 px-6 inline-flex items-center justify-center rounded-xl text-sm font-semibold border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] transition-colors"
                >
                  Login
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[var(--accent-green)]" />
                  Isolated private workspace
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-[var(--accent-indigo)]" />
                  Day, Week & Month calendar
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-[var(--accent-orange)]" />
                  Real task-based streaks
                </span>
              </div>
            </div>

            {/* Application Preview Card */}
            <div className="lg:col-span-6">
              <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)] space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--border-divider)] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="h-8 w-8 rounded-lg bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] flex items-center justify-center">
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        Workspace Preview
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Daily schedule, goals & streaks in one view
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] text-[11px] font-semibold">
                    <Flame className="h-3 w-3 text-[var(--accent-orange)]" />
                    Daily Goal Tracking
                  </span>
                </div>

                {/* Preview Goal Bar */}
                <div className="rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      Daily Target Progress
                    </span>
                    <span className="text-[var(--accent-blue)] font-semibold">
                      2 / 3 completed
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-track)] overflow-hidden">
                    <div className="h-full w-2/3 rounded-full bg-[var(--accent-blue)]" />
                  </div>
                </div>

                {/* Preview Task Items */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="h-4 w-4 text-[var(--accent-green)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-muted)] line-through truncate">
                          Solve calculus practice set
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-[#4F7DF3]" />
                            Mathematics
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            45m
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--accent-green)]/12 text-[var(--accent-green-text)]">
                      Done
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-4 w-4 rounded-md border-2 border-[var(--border-checkbox)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          Review graph traversal algorithms
                        </p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          <span className="inline-flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-[#A78BFA]" />
                            Computer Science
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            60m
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[var(--accent-pink)]/12 text-[var(--accent-pink-text)]">
                      High
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section
          id="features"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface)]/50 py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-blue)]">
                Features
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Everything you need to run a disciplined study routine
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)]">
                Built to keep daily planning fast, clear, and distraction-free across desktop and mobile.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)] hover:border-[var(--border-hover)] transition-colors"
                  >
                    <div
                      className={`h-10 w-10 rounded-xl flex items-center justify-center mb-3.5 ${feature.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                      {feature.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-indigo)]">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Start organizing in under a minute
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)]"
              >
                <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-lg bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] mb-3">
                  Step {item.step}
                </span>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* About & Benefits */}
        <section
          id="about"
          className="border-t border-[var(--border-subtle)] bg-[var(--surface)]/50 py-16 sm:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-blue)]">
                About Study Planner
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                Designed around real study consistency, not busywork
              </h2>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                Most to-do apps ignore how students actually learn. Study Planner combines subject-level organization, flexible rescheduling, configurable daily task targets, and timezone-accurate streak tracking so every completed session counts.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)] space-y-3.5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[var(--accent-green)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Private multi-user accounts
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Every account receives an empty, strictly isolated PostgreSQL workspace for tasks, subjects, settings, and streaks.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[var(--accent-green)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Accurate completion history
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Historical daily targets and activity snapshots remain intact even if you change your daily target later.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[var(--accent-green)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Clean responsive interface
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Full support for Light, Dark, and System themes across desktop, tablet, and mobile screens.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Call To Action */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="rounded-2xl border border-[var(--accent-blue)]/25 bg-[var(--accent-blue)]/8 p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                Ready to organize your study schedule?
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Create your personal Study Planner account in seconds and start planning today&apos;s sessions.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="h-11 px-5 inline-flex items-center justify-center gap-2 rounded-xl text-sm font-semibold bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white shadow-xs transition-colors"
              >
                <span>Create Free Account</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="h-11 px-5 inline-flex items-center justify-center rounded-xl text-sm font-semibold border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-[var(--text-primary)] transition-colors"
              >
                Sign In
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface)] py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[var(--accent-blue)]" />
            <span className="font-semibold text-[var(--text-primary)]">
              {APP_INFO.name}
            </span>
            <span>• v{APP_INFO.version}</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#features" className="hover:text-[var(--text-primary)]">
              Features
            </a>
            <a href="#about" className="hover:text-[var(--text-primary)]">
              About
            </a>
            <Link href="/login" className="hover:text-[var(--text-primary)]">
              Login
            </Link>
            <Link href="/register" className="hover:text-[var(--text-primary)]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
