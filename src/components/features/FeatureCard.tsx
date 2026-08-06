import {
  Calendar,
  ExternalLink,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useState } from "react";
import type { Feature } from "../../types";
import { StatusBadge } from "../common/StatusBadge";
import { PriorityBadge } from "../common/PriorityBadge";
import { ConfirmDialog } from "../common/ConfirmDialog";
import { useStore } from "../../store";
import { format } from "date-fns";

const categoryStyles: Record<
  string,
  { bar: string; icon: string }
> = {
  work: {
    bar: "bg-work-bg",
    icon: "💼",
  },
  side_project: {
    bar: "bg-side-bg",
    icon: "🚀",
  },
  learning: {
    bar: "bg-learn-bg",
    icon: "📚",
  },
  other: {
    bar: "bg-other-bg",
    icon: "✨",
  },
};

interface Props {
  feature: Feature;
  onEdit: (f: Feature) => void;
}

export function FeatureCard({ feature, onEdit }: Props) {
  const { navigate, deleteFeature } = useStore();

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [confirmDelete, setConfirmDelete] = useState(false);

  const style =
    categoryStyles[feature.category] ?? categoryStyles.work;

  const progress = feature.task_count
    ? Math.round(
        ((feature.completed_task_count ?? 0) /
          feature.task_count) *
          100
      )
    : 0;

  return (
    <>
      <div
        className="card overflow-hidden cursor-pointer hover:shadow-card transition-all group flex flex-col"
        onClick={() =>
          navigate("project-detail", feature.id)
        }
      >
        {/* Color bar */}
        <div
          className={`h-1.5 w-full ${
            feature.color ? "" : style.bar
          }`}
          style={
            feature.color
              ? { backgroundColor: feature.color }
              : undefined
          }
        />

        <div className="p-4 flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="font-medium text-text-base text-sm truncate leading-snug">
                {feature.name}
              </h3>
            </div>

            <div
              className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button className="p-1 rounded-lg hover:bg-canvas text-text-muted hover:text-text-base transition-colors">
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </DropdownMenu.Trigger>

                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className="bg-surface border border-border-light rounded-xl shadow-card py-1 w-36 z-50 animate-slide-down"
                    align="end"
                  >
                    <DropdownMenu.Item
                      className="flex items-center gap-2 px-3 py-1.5 text-sm text-text-secondary hover:bg-canvas cursor-pointer"
                      onClick={() => onEdit(feature)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit
                    </DropdownMenu.Item>

                    <DropdownMenu.Item
                      className="flex items-center gap-2 px-3 py-1.5 text-sm text-cancelled-fg hover:bg-cancelled-bg cursor-pointer"
                      onClick={() => setConfirmDelete(true)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </div>

          {/* Description */}
          {feature.description && (
            <p className="text-xs text-text-secondary line-clamp-2 mb-3 leading-relaxed">
              {feature.description}
            </p>
          )}

          {/* Status + Priority */}
          <div className="flex items-center gap-2 mb-3">
            <StatusBadge
              status={feature.status}
              size="sm"
            />
            <PriorityBadge
              priority={feature.priority}
            />
          </div>

          <div className="mt-auto space-y-2">
            {/* Date range */}
            {(feature.start_date || feature.due_date) && (
              <div className="flex items-center gap-1.5 text-xs text-text-muted">
                <Calendar className="w-3 h-3" />
                {feature.start_date && feature.due_date
                  ? `${format(
                      new Date(feature.start_date),
                      "MMM d"
                    )} → ${format(
                      new Date(feature.due_date),
                      "MMM d, yyyy"
                    )}`
                  : feature.start_date
                  ? `From ${format(
                      new Date(feature.start_date),
                      "MMM d, yyyy"
                    )}`
                  : `Until ${format(
                      new Date(feature.due_date!),
                      "MMM d, yyyy"
                    )}`}
              </div>
            )}

            {/* Progress bar */}
            {(feature.task_count ?? 0) > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs text-text-muted mb-1">
                  <span>
                    {feature.completed_task_count}/
                    {feature.task_count} tasks
                  </span>
                  <span>{progress}%</span>
                </div>

                <div className="h-1 bg-border-base rounded-full overflow-hidden">
                  <div
                    className="h-full bg-completed-fg rounded-full transition-all"
                    style={{
                      width: `${progress}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete Project"
        message={`Delete "${feature.name}"? All tasks and subtasks will be permanently removed.`}
        confirmLabel="Delete"
        onConfirm={() =>
          deleteFeature(feature.id)
        }
        danger
      />
    </>
  );
}