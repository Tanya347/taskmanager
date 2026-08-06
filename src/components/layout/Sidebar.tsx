import {
  Sun,
  Settings,
  CheckSquare,
  FolderOpen,
  GraduationCap,
  BookOpen,
} from "lucide-react"

import { useStore } from "../../store"
import { format } from "date-fns"

export function Sidebar() {
  const {
    view,
    navigate,
    features,
    tasks,
    recentFields,
  } = useStore()

  const todayStr = new Date().toISOString().split('T')[0]

  const todayTasks = tasks.filter(
    t =>
      t.due_date?.startsWith(todayStr) &&
      t.status !== "completed" &&
      t.status !== "cancelled"
  )

  const overdueTasks = tasks.filter(t => {
    if (
      !t.due_date ||
      t.status === "completed" ||
      t.status === "cancelled"
    ) {
      return false
    }

    return t.due_date < todayStr
  })

  const inProgressTasks = tasks.filter(
    t => t.status === "in_progress"
  ).length

  return (
    <aside className="w-52 h-full bg-sidebar border-r border-border-light flex flex-col select-none">

      {/* App header */}
      <div
        className="h-14 flex items-center px-4 pt-2"
        style={{ WebkitAppRegion: "drag" } as React.CSSProperties}
      >
        <div
          className="flex items-center gap-2"
          style={{ WebkitAppRegion: "no-drag" } as React.CSSProperties}
        >
          <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center flex-shrink-0">
            <span className="text-white text-xs font-bold">M</span>
          </div>

          <span className="font-semibold text-sm text-text-base">
            MyTasks
          </span>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">

        {/* Today */}
        <SidebarItem
          icon={<Sun className="w-3.5 h-3.5" />}
          label="Today"
          active={view === "today"}
          badge={
            todayTasks.length > 0
              ? String(todayTasks.length)
              : overdueTasks.length > 0
                ? `${overdueTasks.length} overdue`
                : undefined
          }
          badgeClass={
            overdueTasks.length > 0 && todayTasks.length === 0
              ? "bg-cancelled-bg text-cancelled-fg"
              : "bg-inprogress-bg text-inprogress-fg"
          }
          onClick={() => navigate("today")}
        />

        {/* All Tasks */}
        <SidebarItem
          icon={<CheckSquare className="w-3.5 h-3.5" />}
          label="All Tasks"
          active={view === "all-tasks"}
          badge={
            inProgressTasks > 0
              ? String(inProgressTasks)
              : undefined
          }
          badgeClass="bg-inprogress-bg text-inprogress-fg"
          onClick={() => navigate("all-tasks")}
        />

        {/* All Projects */}
        <SidebarItem
          icon={<FolderOpen className="w-3.5 h-3.5" />}
          label="All Projects"
          active={view === "projects"}
          badge={
            features.length > 0
              ? String(features.length)
              : undefined
          }
          onClick={() => navigate("projects")}
        />

        <div className="my-2 mx-2 h-px bg-border-light" />

        {/* Learning */}
        <SidebarItem
          icon={<GraduationCap className="w-3.5 h-3.5" />}
          label="Learning"
          active={
            view === "learning" ||
            view === "learning-field"
          }
          onClick={() => navigate("learning")}
        />

        {/* Journal */}
        <SidebarItem
          icon={<BookOpen className="w-3.5 h-3.5" />}
          label="Journal"
          active={view === "journal"}
          onClick={() => navigate("journal")}
        />

        {(features.length > 0 || recentFields.length > 0) && (
          <div className="mt-4">

            <p className="px-2 py-1 text-xs font-medium text-text-muted uppercase tracking-wider">
              Recent
            </p>

            <div className="space-y-0.5 mt-0.5">

              {/* Recent learning fields */}
              {recentFields.map(f => (
                <button
                  key={`field-${f.id}`}
                  onClick={() =>
                    navigate("learning-field", f.id)
                  }
                  className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-text-secondary hover:bg-border-light hover:text-text-base transition-all flex items-center gap-1.5"
                >
                  <GraduationCap className="w-3 h-3 text-text-muted flex-shrink-0" />
                  <span className="truncate">{f.name}</span>
                </button>
              ))}

              {/* Recent projects */}
              {features
                .slice(0, Math.max(0, 6 - recentFields.length))
                .map(f => (
                  <button
                    key={`proj-${f.id}`}
                    onClick={() =>
                      navigate("project-detail", f.id)
                    }
                    className="w-full text-left px-2 py-1.5 rounded-lg text-xs text-text-secondary hover:bg-border-light hover:text-text-base transition-all flex items-center gap-1.5"
                  >
                    <FolderOpen className="w-3 h-3 text-text-muted flex-shrink-0" />
                    <span className="truncate">{f.name}</span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </nav>

      <div className="p-2 border-t border-border-light">
        <SidebarItem
          icon={<Settings className="w-3.5 h-3.5" />}
          label="Settings"
          active={view === "settings"}
          onClick={() => navigate("settings")}
        />
      </div>
    </aside>
  )
}

function SidebarItem({
  icon,
  label,
  active,
  badge,
  badgeClass,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  badge?: string
  badgeClass?: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-sm transition-all group ${
        active
          ? "bg-accent-light text-accent font-medium"
          : "text-text-secondary hover:bg-border-light hover:text-text-base"
      }`}
    >
      <span
        className={`flex-shrink-0 ${
          active
            ? "text-accent"
            : "text-text-muted group-hover:text-text-secondary"
        }`}
      >
        {icon}
      </span>

      <span className="flex-1 text-left truncate">
        {label}
      </span>

      {badge && (
        <span
          className={`text-xs px-1.5 py-px rounded-full ${
            active
              ? "bg-accent text-white"
              : badgeClass || "bg-border-base text-text-muted"
          }`}
        >
          {badge}
        </span>
      )}
    </button>
  )
}