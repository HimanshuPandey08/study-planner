import { WelcomeSection } from "@/components/dashboard/WelcomeSection";
import { OverviewCards } from "@/components/dashboard/OverviewCards";
import { DailyProgress } from "@/components/dashboard/DailyProgress";
import { TodayTasks } from "@/components/dashboard/TodayTasks";
import { UpcomingEvents } from "@/components/dashboard/UpcomingEvents";
import { UpcomingTasks } from "@/components/dashboard/UpcomingTasks";
import { StreakSummary } from "@/components/dashboard/StreakSummary";
import { WeeklyActivity } from "@/components/dashboard/WeeklyActivity";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <WelcomeSection />
      <OverviewCards />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="xl:col-span-2 space-y-6">
          <DailyProgress />
          <TodayTasks />
          <WeeklyActivity />
        </div>

        <div className="space-y-6">
          <StreakSummary />
          <UpcomingEvents />
          <UpcomingTasks />
        </div>
      </div>
    </div>
  );
}
