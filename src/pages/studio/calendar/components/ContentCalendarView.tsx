import { useState, useMemo, useCallback } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  LayoutGrid,
  List,
  Clock,
  Rocket,
  AlertCircle,
  GripVertical,
} from "lucide-react";
import type { CalendarEvent } from "@/hooks/useContentCalendar";

interface ContentCalendarViewProps {
  events: CalendarEvent[];
  loading: boolean;
  onReschedule: (eventId: number, eventType: "scheduled_job" | "calendar_event" | "publish_log", newDate: string) => void;
  onEventClick?: (event: CalendarEvent) => void;
}

type ViewMode = "month" | "week" | "day";

function getDaysInMonth(year: number, month: number): Date[] {
  const days: Date[] = [];
  const date = new Date(year, month, 1);
  while (date.getMonth() === month) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}

function getWeekDays(date: Date): Date[] {
  const start = new Date(date);
  const day = start.getDay();
  start.setDate(start.getDate() - day);
  const days: Date[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(new Date(start));
    start.setDate(start.getDate() + 1);
  }
  return days;
}

function formatDateKey(d: Date): string {
  return d.toISOString().split("T")[0];
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ContentCalendarView({
  events,
  loading,
  onReschedule,
  onEventClick,
}: ContentCalendarViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dragEvent, setDragEvent] = useState<CalendarEvent | null>(null);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of events) {
      const key = ev.scheduled_at.split("T")[0];
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(ev);
    }
    return map;
  }, [events]);

  const navigatePrev = useCallback(() => {
    setCurrentDate((d) => {
      const nd = new Date(d);
      if (viewMode === "month") nd.setMonth(nd.getMonth() - 1);
      else if (viewMode === "week") nd.setDate(nd.getDate() - 7);
      else nd.setDate(nd.getDate() - 1);
      return nd;
    });
  }, [viewMode]);

  const navigateNext = useCallback(() => {
    setCurrentDate((d) => {
      const nd = new Date(d);
      if (viewMode === "month") nd.setMonth(nd.getMonth() + 1);
      else if (viewMode === "week") nd.setDate(nd.getDate() + 7);
      else nd.setDate(nd.getDate() + 1);
      return nd;
    });
  }, [viewMode]);

  const navigateToday = useCallback(() => {
    setCurrentDate(new Date());
  }, []);

  const handleDragStart = (ev: CalendarEvent) => {
    setDragEvent(ev);
  };

  const handleDrop = (targetDate: Date) => {
    if (!dragEvent) return;
    const newScheduledAt = new Date(targetDate);
    // Preserve the time if possible
    const oldDate = new Date(dragEvent.scheduled_at);
    newScheduledAt.setHours(oldDate.getHours(), oldDate.getMinutes(), 0, 0);

    onReschedule(
      dragEvent.id,
      dragEvent.type,
      newScheduledAt.toISOString()
    );
    setDragEvent(null);
  };

  const today = new Date();

  // Month view
  if (viewMode === "month") {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const days = getDaysInMonth(year, month);
    const firstDayWeekday = days[0]?.getDay() ?? 0;
    const prevMonthPadding = Array.from({ length: firstDayWeekday }, (_, i) => {
      const d = new Date(year, month, 0);
      d.setDate(d.getDate() - (firstDayWeekday - 1 - i));
      return d;
    });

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
            <h2 className="text-sm font-inter font-semibold text-ink-black min-w-[140px] text-center">
              {MONTH_NAMES[month]} {year}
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

          <div className="flex items-center bg-paper rounded-lg p-0.5">
            <button
              onClick={() => setViewMode("month")}
              className={`px-3 py-1 rounded-md text-[11px] font-inter font-medium transition-colors flex items-center gap-1 ${
                viewMode === "month" ? "bg-white text-ink-black shadow-sm" : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              Month
            </button>
            <button
              onClick={() => setViewMode("week")}
              className={`px-3 py-1 rounded-md text-[11px] font-inter font-medium transition-colors flex items-center gap-1 ${
                (viewMode as ViewMode) === "week" ? "bg-white text-ink-black shadow-sm" : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              <List className="w-3 h-3" />
              Week
            </button>
            <button
              onClick={() => setViewMode("day")}
              className={`px-3 py-1 rounded-md text-[11px] font-inter font-medium transition-colors flex items-center gap-1 ${
                (viewMode as ViewMode) === "day" ? "bg-white text-ink-black shadow-sm" : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              <CalendarDays className="w-3 h-3" />
              Day
            </button>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 border-b border-soft-grey">
          {WEEKDAY_NAMES.map((name) => (
            <div key={name} className="px-2 py-2 text-center text-[11px] font-inter font-medium text-metadata-grey uppercase tracking-wide">
              {name}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 auto-rows-fr" style={{ minHeight: "480px" }}>
          {/* Padding days from previous month */}
          {prevMonthPadding.map((d, i) => (
            <div
              key={`pad-${i}`}
              className="border-r border-b border-soft-grey/30 bg-paper/30 px-2 py-1.5 min-h-[80px]"
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(d)}
            >
              <span className="text-[11px] text-metadata-grey/40 font-inter">{d.getDate()}</span>
            </div>
          ))}

          {/* Actual days */}
          {days.map((d) => {
            const key = formatDateKey(d);
            const dayEvents = eventsByDate.get(key) || [];
            const isToday = isSameDay(d, today);

            return (
              <div
                key={key}
                className={`border-r border-b border-soft-grey/50 px-2 py-1.5 min-h-[80px] transition-colors hover:bg-paper/20 ${
                  isToday ? "bg-violet-50/30" : ""
                }`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(d)}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`text-[11px] font-inter font-medium w-6 h-6 rounded-full flex items-center justify-center ${
                      isToday ? "bg-violet-600 text-white" : "text-ink-black"
                    }`}
                  >
                    {d.getDate()}
                  </span>
                  {dayEvents.length > 0 && (
                    <span className="text-[10px] text-metadata-grey font-inter">
                      {dayEvents.length}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      draggable
                      onDragStart={() => handleDragStart(ev)}
                      onClick={() => onEventClick?.(ev)}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-inter truncate cursor-move hover:opacity-80 transition-opacity"
                      style={{
                        backgroundColor: ev.color + "20",
                        borderLeft: `2px solid ${ev.color}`,
                        color: ev.color,
                      }}
                      title={ev.title}
                    >
                      <GripVertical className="w-2.5 h-2.5 shrink-0 opacity-50" />
                      <span className="truncate">{ev.title}</span>
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <p className="text-[10px] text-metadata-grey font-inter pl-1">
                      +{dayEvents.length - 3} more
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Drag hint */}
        <div className="px-5 py-2 border-t border-soft-grey bg-paper/30 flex items-center gap-2">
          <GripVertical className="w-3 h-3 text-metadata-grey" />
          <span className="text-[10px] text-metadata-grey font-inter">
            Drag events to reschedule them. Events will snap to the new date.
          </span>
        </div>
      </div>
    );
  }

  // Week view
  if (viewMode === "week") {
    const weekDays = getWeekDays(currentDate);
    const weekStart = weekDays[0];
    const weekEnd = weekDays[6];

    return (
      <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
        <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <button onClick={navigatePrev} className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <h2 className="text-sm font-inter font-semibold text-ink-black">
              {weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} —{" "}
              {weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </h2>
            <button onClick={navigateNext} className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={navigateToday} className="ml-2 px-3 py-1 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:bg-soft-grey/30 transition-colors">
              Today
            </button>
          </div>
          <div className="flex items-center bg-paper rounded-lg p-0.5">
            {(["month", "week", "day"] as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3 py-1 rounded-md text-[11px] font-inter font-medium transition-colors capitalize ${
                  viewMode === m ? "bg-white text-ink-black shadow-sm" : "text-metadata-grey hover:text-ink-black"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-7 divide-x divide-soft-grey/50">
          {weekDays.map((d) => {
            const key = formatDateKey(d);
            const dayEvents = eventsByDate.get(key) || [];
            const isToday = isSameDay(d, today);

            return (
              <div
                key={key}
                className={`min-h-[400px] p-2 ${isToday ? "bg-violet-50/20" : ""}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(d)}
              >
                <div className={`text-center py-2 mb-2 ${isToday ? "bg-violet-100 rounded-lg" : ""}`}>
                  <p className="text-[11px] font-inter font-medium text-metadata-grey uppercase">
                    {WEEKDAY_NAMES[d.getDay()]}
                  </p>
                  <p className={`text-sm font-inter font-semibold mt-0.5 ${isToday ? "text-violet-700" : "text-ink-black"}`}>
                    {d.getDate()}
                  </p>
                </div>
                <div className="space-y-1.5">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      draggable
                      onDragStart={() => handleDragStart(ev)}
                      onClick={() => onEventClick?.(ev)}
                      className="px-2 py-1.5 rounded text-[10px] font-inter cursor-move hover:opacity-80 transition-opacity border-l-2"
                      style={{
                        backgroundColor: ev.color + "15",
                        borderColor: ev.color,
                        color: ev.color,
                      }}
                    >
                      <div className="flex items-center gap-1 mb-0.5">
                        {ev.status === "published" && <Rocket className="w-2.5 h-2.5" />}
                        {ev.status === "pending" && <Clock className="w-2.5 h-2.5" />}
                        {ev.status === "failed" && <AlertCircle className="w-2.5 h-2.5" />}
                        <span className="font-medium truncate">{ev.title}</span>
                      </div>
                      <span className="opacity-70">{ev.channel_label || "Manual"}</span>
                    </div>
                  ))}
                  {dayEvents.length === 0 && (
                    <p className="text-[10px] text-metadata-grey/40 font-inter text-center py-4">
                      No events
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Day view
  const dayKey = formatDateKey(currentDate);
  const dayEvents = eventsByDate.get(dayKey) || [];

  return (
    <div className="bg-white rounded-xl border border-soft-grey overflow-hidden">
      <div className="px-5 py-3 border-b border-soft-grey flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <button onClick={navigatePrev} className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="text-sm font-inter font-semibold text-ink-black">
            {currentDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </h2>
          <button onClick={navigateNext} className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/30 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button onClick={navigateToday} className="ml-2 px-3 py-1 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:bg-soft-grey/30 transition-colors">
            Today
          </button>
        </div>
        <div className="flex items-center bg-paper rounded-lg p-0.5">
          {(["month", "week", "day"] as ViewMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setViewMode(m)}
              className={`px-3 py-1 rounded-md text-[11px] font-inter font-medium transition-colors capitalize ${
                viewMode === m ? "bg-white text-ink-black shadow-sm" : "text-metadata-grey hover:text-ink-black"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5">
        {dayEvents.length === 0 ? (
          <div className="text-center py-12">
            <CalendarDays className="w-8 h-8 text-soft-grey mx-auto mb-3" />
            <p className="text-sm text-metadata-grey font-inter">No scheduled events</p>
          </div>
        ) : (
          <div className="space-y-3">
            {dayEvents.map((ev) => (
              <div
                key={ev.id}
                draggable
                onDragStart={() => handleDragStart(ev)}
                onClick={() => onEventClick?.(ev)}
                className="flex items-start gap-3 p-4 rounded-xl border border-soft-grey hover:bg-paper/50 transition-colors cursor-move"
              >
                <div
                  className="w-1.5 h-10 rounded-full shrink-0 mt-0.5"
                  style={{ backgroundColor: ev.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-inter font-medium text-ink-black">{ev.title}</h4>
                    <span
                      className="px-1.5 py-0.5 rounded text-[10px] font-inter font-medium uppercase"
                      style={{ backgroundColor: ev.color + "20", color: ev.color }}
                    >
                      {ev.type.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-metadata-grey font-inter mb-1">
                    {ev.channel_label || "Manual"}
                    {ev.event_type && ` · ${ev.event_type}`}
                  </p>
                  {ev.notes && (
                    <p className="text-[11px] text-metadata-grey/80 font-inter">{ev.notes}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-[10px] text-metadata-grey font-inter flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(ev.scheduled_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className={`text-[10px] font-inter font-medium px-1.5 py-0.5 rounded ${
                      ev.status === "published" ? "bg-emerald-50 text-emerald-700" :
                      ev.status === "pending" ? "bg-amber-50 text-amber-700" :
                      ev.status === "failed" ? "bg-red-50 text-red-700" :
                      "bg-slate-50 text-slate-700"
                    }`}>
                      {ev.status}
                    </span>
                  </div>
                </div>
                <GripVertical className="w-4 h-4 text-metadata-grey/30 shrink-0 mt-1" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}