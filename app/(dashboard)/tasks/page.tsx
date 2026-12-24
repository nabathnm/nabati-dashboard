import PinnedTasks from "@/features/tasks/components/pinned-tasks";
import TaskSummary from "@/features/tasks/components/task-summary";
import TaskViewSwitcher from "@/features/tasks/components/task-view-switcher";

export default function TasksPage() {
  return (
    <div className="space-y-6">
      {/* Metric Cards Row */}
      <TaskSummary />

      {/* Main Workspace (View Switcher + Pinned Sidebar) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5 items-start">
        <div className="lg:col-span-4 min-w-0">
          <TaskViewSwitcher />
        </div>

        <div className="lg:col-span-1 sticky top-20">
          <PinnedTasks className="w-full max-h-[calc(100vh-140px)]" />
        </div>
      </div>
    </div>
  );
}
