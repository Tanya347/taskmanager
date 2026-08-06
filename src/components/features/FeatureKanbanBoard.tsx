import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  useDroppable,
} from "@dnd-kit/core";

import {
  useSortable,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { Plus, Calendar } from "lucide-react";

import type { Feature, Status } from "../../types";
import { FEATURE_STATUSES } from "../../types";
import { StatusBadge } from "../common/StatusBadge";
import { PriorityBadge } from "../common/PriorityBadge";
import { useStore } from "../../store";
import { format, parseISO } from "date-fns";

const columnConfig:
  Partial<Record<Status, { bg: string; border: string }>> &
  Record<string, { bg: string; border: string }> = {
  backlog: {
    bg: "bg-backlog-bg/40",
    border: "border-backlog-border",
  },
  in_progress: {
    bg: "bg-inprogress-bg/40",
    border: "border-inprogress-border",
  },
  completed: {
    bg: "bg-completed-bg/40",
    border: "border-completed-border",
  },
  cancelled: {
    bg: "bg-cancelled-bg/40",
    border: "border-cancelled-border",
  },
};

const categoryDot: Record<string, string> = {
  work: "bg-work-fg",
  side_project: "bg-side-fg",
  learning: "bg-learn-fg",
  other: "bg-other-fg",
};

interface Props {
  features: Feature[];
  onEdit: (f: Feature) => void;
  onNew: () => void;
}

export function FeatureKanbanBoard({
  features,
  onEdit,
  onNew,
}: Props) {
  const { navigate, updateFeature } = useStore();

  const [activeFeature, setActiveFeature] =
    useState<Feature | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const getColumnFeatures = (status: Status) =>
    features.filter((f) => f.status === status);

  const handleDragStart = (e: DragStartEvent) => {
    const f = features.find((f) => f.id === e.active.id);
    if (f) setActiveFeature(f);
  };

  const handleDragEnd = async (e: DragEndEvent) => {
    setActiveFeature(null);

    const { active, over } = e;
    if (!over) return;

    const featureId = active.id as string;
    const f = features.find((f) => f.id === featureId);
    if (!f) return;

    // Column droppable takes priority; fall back to target card's column
    const colStatus =
      over.data?.current?.status as Status | undefined;

    const overFeatureStatus = features.find(
      (feat) => feat.id === (over.id as string)
    )?.status;

    const targetStatus = colStatus ?? overFeatureStatus;

    if (targetStatus && targetStatus !== f.status) {
      await updateFeature(featureId, {
        status: targetStatus,
      });
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 h-full overflow-x-auto pb-4">
        {FEATURE_STATUSES.map((s) => (
          <FeatureColumn
            key={s.value}
            status={s.value}
            label={s.label}
            features={getColumnFeatures(s.value)}
            onCardClick={(f) =>
              navigate("project-detail", f.id)
            }
            onEdit={onEdit}
            onNew={onNew}
          />
        ))}
      </div>

      <DragOverlay>
        {activeFeature && (
          <div className="bg-surface rounded-xl p-3 shadow-card border border-border-light opacity-90 rotate-1 text-sm font-medium text-text-base">
            {activeFeature.name}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}

function FeatureColumn({
  status,
  label,
  features,
  onCardClick,
  onEdit,
  onNew,
}: {
  status: Status;
  label: string;
  features: Feature[];
  onCardClick: (f: Feature) => void;
  onEdit: (f: Feature) => void;
  onNew: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
    data: { status },
  });

  const cfg =
    columnConfig[status] ?? {
      bg: "bg-backlog-bg/40",
      border: "border-backlog-border",
    };

  return (
    <div className={`flex flex-col rounded-2xl ${cfg.bg} min-w-[240px] w-60 flex-shrink-0 transition-all ${isOver ? 'ring-2 ring-accent':''}`}>
        {/* Header */}
        <div className={`flex items-center justify-between px-3 py-2.5 border-b ${cfg.border}`}>
            <div className="flex items-center gap-2">
                <StatusBadge status={status} size="sm"/>
                <span className="text-xs text-text-muted">{features.length}</span>    
            </div>    
            <button
                className="p-0.5 rounded hover:bg-white/40 text-text-muted hover:text-text-base transition-colors"
                onClick={onNew}
            >  
                <Plus className="w-3.5 h-3.5"/>
            </button>
        </div>     

        {/* Cards */}
        <div ref={setNodeRef} className="flex-1 p-2 space-y-2 min-h-[100px] overflow-y-auto">
            <SortableContext items={features.map(f => f.id)} strategy={verticalListSortingStrategy}>
                {features.map(f => (
                    <FeatureKanbanCard key={f.id} feature={f} onClick={() => onCardClick(f)} onEdit={() => onEdit(f)} />
                ))}
            </SortableContext>
            {features.length === 0 && (
                <div className="flex items-center justify-center h-12 text-xs text-text-muted rounded-xl border-2 border-dashed border-white/40 cursor-pointer hover:border-accent/30 transitions-colors" onClick={onNew}>
                    Drop here or <span className="text-accent ml-1">add project</span>
                </div>
            )}
        </div>
    </div>
  )
}

function FeatureKanbanCard({
  feature,
  onClick,
  onEdit,
}: {
  feature: Feature;
  onClick: () => void;
  onEdit: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: feature.id,
    data: { feature },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const progress = feature.task_count
    ? Math.round(
        ((feature.completed_task_count ?? 0) /
          feature.task_count) *
          100
      )
    : null;

  const dateRange =
    feature.start_date && feature.due_date
      ? `${format(
          parseISO(feature.start_date),
          "MMM d"
        )} → ${format(
          parseISO(feature.due_date),
          "MMM d"
        )}`
      : feature.due_date
      ? `Until ${format(
          parseISO(feature.due_date),
          "MMM d"
        )}`
      : feature.start_date
      ? `From ${format(
          parseISO(feature.start_date),
          "MMM d"
        )}`
      : null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-surface rounded-xl p-3 shadow-soft border border-border-light cursor-pointer hover:shadow-card transition-all group"
      onClick={onClick}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <p className="text-sm font-medium text-text-base leading-snug line-clamp-2">
          {feature.name}
        </p>

        <span
          className={`w-2 h-2 rounded-full flex-shrink-0 mt-1 ${
            categoryDot[feature.category] ?? "bg-backlog-fg"
          }`}
        />
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-2">
        <PriorityBadge
          priority={feature.priority}
          showLabel={false}
        />

        <span className="text-xs text-text-muted">
          {feature.category.replace("_", " ")}
        </span>
      </div>

      {dateRange && (
        <div className="flex items-center gap-1 text-xs text-text-muted mb-2">
          <Calendar className="w-3 h-3" />
          {dateRange}
        </div>
      )}

      {progress !== null && feature.task_count! > 0 && (
        <div>
          <div className="flex justify-between text-xs text-text-muted mb-0.5">
            <span>
              {feature.completed_task_count}/{feature.task_count}
            </span>

            <span>{progress}%</span>
          </div>

          <div className="h-1 bg-border-base rounded-full overflow-hidden">
            <div
              className="h-full bg-completed-fg rounded-full"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}