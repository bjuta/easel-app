import { useState, useMemo, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Users,
  GripVertical,
  Briefcase,
  Image,
  Calendar,
  Clock,
  AlertTriangle,
} from "lucide-react";
import type { TeamMember, AssignmentBlock } from "@/hooks/useTeamCapacity";

interface TeamCapacityViewProps {
  members: TeamMember[];
  assignments: AssignmentBlock[];
  loading: boolean;
  onReassign: (blockId: string, newAssigneeId: string, newStartAt?: string) => void;
  onEventClick?: (block: AssignmentBlock) => void;
}

function getDayRange(baseDate: Date, days: number): Date[] {
  const arr: Date[] = [];
  const start = new Date(baseDate);
  start.setHours(0, 0, 0, 0);
  for (let i = 0; i < days; i++) {
    arr.push(new Date(start));
    start.setDate(start.getDate() + 1);
  }
  return arr;
}

function formatDateKey(d: Date): string {
  return d.toISOString().split("T")[0];
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export default function TeamCapacityView({
  members,
  assignments,
  loading,
  onReassign,
  onEventClick,
}: TeamCapacityViewProps) {
  const [baseDate, setBaseDate] = useState(new Date());
  const [dragBlock, setDragBlock] = useState<AssignmentBlock | null>(null);
  const today = new Date();

  const days = useMemo(() => getDayRange(baseDate, 14), [baseDate]);

  const blocksByMemberAndDay = useMemo(() => {
    const map = new Map<string, Map<string, AssignmentBlock[]>>();
    for (const m of members) {
      map.set(m.id, new Map<string, AssignmentBlock[]>());
    }
    for (const b of assignments) {
      const memberMap = map.get(b.assigned_to);
      if (!memberMap) continue;

      const blockStart = new Date(b.start_at);
      const blockEnd = new Date(b.end_at);

      for (const d of days) {
        const dk = formatDateKey(d);
        const dayStart = new Date(dk + "T00:00:00");
        const dayEnd = new Date(dk + "T23:59:59");
        // Overlap check
        if (blockEnd >= dayStart && blockStart <= dayEnd) {
          if (!memberMap.has(dk)) memberMap.set(dk, []);
          memberMap.get(dk)!.push(b);
        }
      }
    }
    return map;
  }, [members, assignments, days]);

  const navigatePrev = useCallback(() => {
    setBaseDate((d) => {
      const nd = new Date(d);
      nd.setDate(nd.getDate() - 14);
      return nd;
    });
  }, []);

  const navigateNext = useCallback(() => {
    setBaseDate((d) => {
      const nd = new Date(d);
      nd.setDate(nd.getDate() + 14);
      return nd;
    });
  }, []);

  const navigateToday = useCallback(() => {
    setBaseDate(new Date());
  }, []);

  const handleDrop = (memberId: string, targetDay: Date) => {
    if (!dragBlock) return;
    const newStart = formatDateKey(targetDay) + "T09:00:00";
    onReassign(dragBlock.id, memberId, newStart);
    setDragBlock(null);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-12 text-center">
        <Users className="w-8 h-8 text-soft-grey mx-auto mb-3 animate-pulse" />
        <p className="text-sm text-metadata-grey font-inter">Loading team capacity...</p>
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-soft-grey p-12 text-center">
        <Users className="w-8 h-8 text-soft-grey mx-auto mb-3" />
        <p className="text-sm text-metadata-grey font-inter">No team members in this organization.</p>
      </div>
    );
  }

  const gridCols = 14;

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={navigatePrev}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-inter font-semibold text-ink-black min-w-[180px] text-center">
            {days[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} —{" "}
            {days[days.length - 1].toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </h2>
          <button
            onClick={navigateNext}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            onClick={navigateToday}
            className="ml-2 px-3 py-1 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:bg-soft-grey/30 transition-colors"
          >
            Today
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-metadata-grey font-inter">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            Brief
            <span className="w-2 h-2 rounded-full bg-indigo-500 ml-2" />
            Asset
            <span className="w-2 h-2 rounded-full bg-violet-500 ml-2" />
            Event
          </div>
        </div>
      </div>

      {/* Swimlane header */}
      <div className="grid" style={{ gridTemplateColumns: `200px repeat(${gridCols}, minmax(80px, 1fr))` }}>
        <div className="border-r border-b border-soft-grey px-3 py-2 text-[11px] font-inter font-medium text-metadata-grey bg-paper/40 sticky left-0 z-10">
          Team Member
        </div>
        {days.map((d, i) => {
          const isToday = isSameDay(d, today);
          const isWeekend = d.getDay() === 0 || d.getDay() === 6;
          return (
            <div
              key={i}
              className={`border-r border-b border-soft-grey px-1 py-2 text-center ${
                isToday ? "bg-violet-50/40" : isWeekend ? "bg-paper/50" : ""
              }`}
            >
              <p className="text-[10px] font-inter text-metadata-grey uppercase">{DAY_NAMES[d.getDay()]}</p>
              <p
                className={`text-sm font-inter font-semibold mt-0.5 ${
                  isToday ? "text-violet-700" : "text-ink-black"
                }`}
              >
                {d.getDate()}
              </p>
              <p className="text-[9px] text-metadata-grey/60 font-inter">{MONTH_NAMES[d.getMonth()]}</p>
            </div>
          );
        })}
      </div>

      {/* Swimlane rows */}
      <div className="divide-y divide-soft-grey/50">
        {members.map((member) => {
          const memberMap = blocksByMemberAndDay.get(member.id);
          const totalBlocks = assignments.filter((a) => a.assigned_to === member.id).length;

          return (
            <div
              key={member.id}
              className="grid hover:bg-paper/20 transition-colors"
              style={{ gridTemplateColumns: `200px repeat(${gridCols}, minmax(80px, 1fr))` }}
            >
              {/* Member cell */}
              <div className="border-r border-soft-grey/50 px-3 py-3 flex items-center gap-2.5 sticky left-0 bg-white z-10">
                <div className="w-8 h-8 rounded-full bg-soft-grey/40 flex items-center justify-center text-[11px] font-inter font-semibold text-metadata-grey shrink-0">
                  {member.avatar_url ? (
                    <img
                      src={member.avatar_url}
                      alt={member.full_name || ""}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    getInitials(member.full_name || "TM")
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-inter font-medium text-ink-black truncate">
                    {member.full_name || "Team Member"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] text-metadata-grey font-inter capitalize">{member.role}</span>
                    {totalBlocks > 0 && (
                      <span className="text-[10px] px-1 py-0.5 rounded bg-soft-grey/30 text-metadata-grey font-inter">
                        {totalBlocks} task{totalBlocks !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Day cells */}
              {days.map((d, i) => {
                const dk = formatDateKey(d);
                const dayBlocks = memberMap?.get(dk) || [];
                const isToday = isSameDay(d, today);
                const isWeekend = d.getDay() === 0 || d.getDay() === 6;

                return (
                  <div
                    key={i}
                    className={`border-r border-soft-grey/40 px-1 py-1 min-h-[56px] transition-colors ${
                      isToday ? "bg-violet-50/20" : isWeekend ? "bg-paper/30" : ""
                    }`}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDrop(member.id, d)}
                  >
                    <div className="space-y-1">
                      {dayBlocks.map((b) => (
                        <div
                          key={b.id}
                          draggable
                          onDragStart={() => setDragBlock(b)}
                          onClick={() => onEventClick?.(b)}
                          className="flex items-center gap-1 px-1.5 py-1 rounded text-[10px] font-inter truncate cursor-move hover:opacity-80 transition-opacity border-l-2"
                          style={{
                            backgroundColor: b.color + "18",
                            borderColor: b.color,
                            color: b.color,
                          }}
                          title={`${b.title} (${b.status})`}
                        >
                          {b.type === "brief" && <Briefcase className="w-2.5 h-2.5 shrink-0" />}
                          {b.type === "asset" && <Image className="w-2.5 h-2.5 shrink-0" />}
                          {b.type === "calendar_event" && <Calendar className="w-2.5 h-2.5 shrink-0" />}
                          <span className="truncate">{b.title}</span>
                          {b.priority === "urgent" && (
                            <AlertTriangle className="w-2.5 h-2.5 shrink-0 ml-auto" />
                          )}
                          <GripVertical className="w-2.5 h-2.5 shrink-0 opacity-40 ml-auto" />
                        </div>
                      ))}
                      {dayBlocks.length === 0 && (
                        <div className="h-full min-h-[40px] flex items-center justify-center">
                          <span className="text-[10px] text-metadata-grey/20 font-inter">—</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Drag hint */}
      <div className="px-5 py-2 border-t border-soft-grey bg-paper/30 flex items-center gap-2">
        <GripVertical className="w-3 h-3 text-metadata-grey" />
        <span className="text-[10px] text-metadata-grey font-inter">
          Drag tasks between team members or across days to reassign and reschedule.
        </span>
      </div>
    </div>
  );
}