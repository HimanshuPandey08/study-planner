import { WelcomeSection } from "@/components/dashboard/WelcomeSection";
import { TodayTasks } from "@/components/dashboard/TodayTasks";
import { QuickTasksWidget } from "@/components/dashboard/QuickTasksWidget";
import { UpcomingEvents } from "@/components/dashboard/UpcomingEvents";
import { OverviewCards } from "@/components/dashboard/OverviewCards";
import { DailyProgress } from "@/components/dashboard/DailyProgress";
import { StreakSummary } from "@/components/dashboard/StreakSummary";
import { WeeklyActivity } from "@/components/dashboard/WeeklyActivity";
import { UpcomingTasks } from "@/components/dashboard/UpcomingTasks";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Section 1: Welcome / Greeting */}
      <WelcomeSection />

      {/* Section 2: Today's Study Schedule (primary academic workload) */}
      <section aria-label="Today's study schedule">
        <TodayTasks />
      </section>

      {/* Section 3: Quick Tasks (personal reminders separate from study streaks) */}
      <section aria-label="Quick tasks">
        <QuickTasksWidget />
      </section>

      {/* Section 4: Upcoming Events */}
      <section aria-label="Upcoming events">
        <UpcomingEvents />
      </section>

      {/* Section 5: Remaining Dashboard Information (stats, progress, streaks & analytics) */}
      <section
        aria-label="Progress and study statistics"
        className="space-y-5 pt-2 border-t border-[var(--border-divider)]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Study Progress &amp; Insights
          </h2>
        </div>

        <OverviewCards />

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <div className="xl:col-span-2 space-y-6">
            <DailyProgress />
            <WeeklyActivity />
          </div>

          <div className="space-y-6">
            <StreakSummary />
            <UpcomingTasks />
          </div>
        </div>
      </section>
    </div>
  );
}
