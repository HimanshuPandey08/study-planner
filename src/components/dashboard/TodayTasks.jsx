"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  Clock,
  Pencil,
  Plus,
} from "lucide-react";
import { PRIORITY_META, TASK_STATUS } from "@/lib/constants";
import { formatDuration } from "@/lib/date-utils";
import { useApp } from "@/context/AppProvider";
import { Card, CardHeader } from "@/components/common/Card";
import { Button } from "@/components/common/Button";
import { Badge } from "@/components/common/Badge";
import { EmptyState } from "@/components/common/EmptyState";

export function TodayTasks() {
  const {
    todayKey,
    dashboardStats,
    subjectMap,
    toggleTaskStatus,
    openTaskModal,
  } = useApp();

  const { todayTasks } = dashboardStats;

  return (
    <Card>
      <CardHeader
        title="Today's Study Schedule"
        subtitle={
          todayTasks.length > 0
            ? `${todayTasks.length} scheduled session${
                todayTasks.length === 1 ? "" : "s"
              } for today`
            : "Your daily study plan"
        }
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => openTaskModal({ defaultDate: todayKey })}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Task
            </Button>
            <Link
              href="/planner"
              className="inline-flex items-center gap-1 h-8 px-3 rounded-xl text-xs font-medium text-[#4F7DF3] hover:bg-[#4F7DF3]/10 transition-colors"
            >
              View All Tasks
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        }
      />

      {todayTasks.length === 0 ? (
        <EmptyState
          compact
          icon={CalendarPlus}
          title="No tasks scheduled for today"
          description="Add a study session to organize what you want to accomplish today."
          action={
            <Button
              size="sm"
              onClick={() => openTaskModal({ defaultDate: todayKey })}
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule Today&apos;s First Task
            </Button>
          }
        />
      ) : (
        <div className="divide-y divide-[#F1F4FA]">
          {todayTasks.map((task) => {
            const isCompleted = task.status === TASK_STATUS.COMPLETED;
            const subject = subjectMap.get(task.subjectId);
            const priorityMeta =
              PRIORITY_META[task.priority] || PRIORITY_META.MEDIUM;

            return (
              <div
                key={task.id}
                className="py-3 first:pt-1 last:pb-1 flex items-start gap-3"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isCompleted}
                  aria-label={
                    isCompleted
                      ? `Mark "${task.title}" as pending`
                      : `Mark "${task.title}" as completed`
                  }
                  onClick={() => toggleTaskStatus(task.id)}
                  className={`mt-0.5 h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7DF3]/50 ${
                    isCompleted
                      ? "bg-[#34B67A] border-[#34B67A] text-white"
                      : "bg-white border-[#CFD6E6] hover:border-[#4F7DF3]"
                  }`}
                >
                  {isCompleted && <Check className="h-3.5 w-3.5 stroke-[2.5]" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      className={`text-sm font-medium break-words ${
                        isCompleted
                          ? "line-through text-[#A0A7B5]"
                          : "text-[#202538]"
                      }`}
                    >
                      {task.title}
                    </p>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge
                        className={
                          isCompleted
                            ? "bg-[#34B67A]/12 text-[#238D5C] border-[#34B67A]/25"
                            : "bg-[#6366F1]/10 text-[#4F52C9] border-[#6366F1]/20"
                        }
                      >
                        {isCompleted ? "Completed" : "Pending"}
                      </Badge>
                      <button
                        type="button"
                        onClick={() => openTaskModal({ task })}
                        aria-label={`Edit "${task.title}"`}
                        className="p-1 rounded-lg text-[#A0A7B5] hover:text-[#202538] hover:bg-[#F7F8FC] transition-colors cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    {subject && (
                      <Badge
                        dotColor={subject.color}
                        className="bg-[#F7F8FC] text-[#202538] border-[#E9ECF3]"
                      >
                        {subject.name}
                      </Badge>
                    )}

                    <Badge className={priorityMeta.badgeClass}>
                      {priorityMeta.label}
                    </Badge>

                    <span className="inline-flex items-center gap-1 text-xs text-[#788197]">
                      <Clock className="h-3 w-3 text-[#A0A7B5]" />
                      {formatDuration(task.estimatedMinutes)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
