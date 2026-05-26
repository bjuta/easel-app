import { useState } from "react";
import { BrandConfigProvider, useBrandConfig } from "@/contexts/BrandConfigContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useContentCalendar } from "@/hooks/useContentCalendar";
import { useTeamCapacity } from "@/hooks/useTeamCapacity";
import ContentCalendarView from "./components/ContentCalendarView";
import TeamCapacityView from "./components/TeamCapacityView";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import {
  ArrowLeft,
  CalendarDays,
  Building2,
  Loader2,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

type CalendarViewMode = "events" | "team";

function CalendarPageContent() {
  const navigate = useNavigate();
  const { organizationId } = useBrandConfig();
  const { effectivePlan } = useSubscription(organizationId);
  const isTeamPlan = effectivePlan === "Team" || effectivePlan === "Enterprise";

  const [calendarView, setCalendarView] = useState<CalendarViewMode>("events");

  const { events, loading: eventsLoading, error: eventsError, refresh: refreshEvents, rescheduleEvent, createCalendarEvent } =
    useContentCalendar(organizationId);

  const {
    members,
    assignments,
    loading: teamLoading,
    error: teamError,
    refresh: refreshTeam,
    reassignEntity,
  } = useTeamCapacity(organizationId);

  const [newEventOpen, setNewEventOpen] = useState(false);
  const [newEventForm, setNewEventForm] = useState({
    title: "",
    scheduled_at: "",
    channel_key: "",
    notes: "",
    assigned_to: "",
  });
  const [creating, setCreating] = useState(false);

  async function handleCreateEvent() {
    if (!newEventForm.title || !newEventForm.scheduled_at) return;
    setCreating(true);
    try {
      await createCalendarEvent({
        title: newEventForm.title,
        scheduled_at: newEventForm.scheduled_at,
        channel_key: newEventForm.channel_key || undefined,
        notes: newEventForm.notes || undefined,
        assigned_to: newEventForm.assigned_to || undefined,
      });
      setNewEventOpen(false);
      setNewEventForm({ title: "", scheduled_at: "", channel_key: "", notes: "", assigned_to: "" });
    } catch (e) {
      console.error(e);
    }
    setCreating(false);
  }

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-[1400px] mx-auto px-4 md:px-6 py-6">
        {/* Breadcrumb */}
        <div className="mb-5">
          <button
            onClick={() => navigate("/studio")}
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-3 font-inter"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </button>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h1 className="font-garamond text-2xl font-semibold text-ink-black">
                  Content Calendar
                </h1>
                <p className="text-xs text-metadata-grey font-inter mt-0.5">
                  View and manage scheduled publishes across all connected channels.
                </p>
              </div>
            </div>
            {organizationId && isTeamPlan && (
              <div className="flex items-center gap-2">
                {/* View mode toggle */}
                <div className="flex items-center bg-paper rounded-lg p-0.5 mr-2 border border-soft-grey/50">
                  <button
                    onClick={() => setCalendarView("events")}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-inter font-medium transition-colors ${
                      calendarView === "events"
                        ? "bg-white text-ink-black shadow-sm"
                        : "text-metadata-grey hover:text-ink-black"
                    }`}
                  >
                    Events
                  </button>
                  <button
                    onClick={() => setCalendarView("team")}
                    className={`px-3 py-1.5 rounded-md text-[11px] font-inter font-medium transition-colors ${
                      calendarView === "team"
                        ? "bg-white text-ink-black shadow-sm"
                        : "text-metadata-grey hover:text-ink-black"
                    }`}
                  >
                    Team Capacity
                  </button>
                </div>
                <button
                  onClick={() => {
                    if (calendarView === "events") refreshEvents();
                    else refreshTeam();
                  }}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors"
                  title="Refresh"
                >
                  <Loader2 className={`w-3.5 h-3.5 ${(eventsLoading || teamLoading) ? "animate-spin" : ""}`} />
                </button>
                {calendarView === "events" && (
                  <button
                    onClick={() => setNewEventOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-black/80 transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Event
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* No org warning */}
        {!organizationId && (
          <div className="mb-5 p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
            <Building2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-inter font-medium">Select an Organization</p>
              <p className="text-xs text-amber-700 font-inter mt-0.5">
                The calendar is scoped to an organization. Choose one from the navbar dropdown.
              </p>
            </div>
          </div>
        )}

        {/* Plan gate */}
        {organizationId && !isTeamPlan && (
          <div className="mb-5">
            <UpgradeBanner
              feature="Content calendar"
              requiredPlan="Team"
              currentPlan={effectivePlan}
            />
          </div>
        )}

        {(eventsError || teamError) && (
          <div className="mb-5 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            {eventsError || teamError}
          </div>
        )}

        {organizationId && isTeamPlan && calendarView === "events" && (
          <ContentCalendarView
            events={events}
            loading={eventsLoading}
            onReschedule={rescheduleEvent}
            onEventClick={(ev) => {
              if (ev.asset_id) {
                navigate(`/studio/editor?id=${ev.asset_id}`);
              }
            }}
          />
        )}

        {organizationId && isTeamPlan && calendarView === "team" && (
          <TeamCapacityView
            members={members}
            assignments={assignments}
            loading={teamLoading}
            onReassign={reassignEntity}
            onEventClick={(block) => {
              if (block.type === "asset") {
                navigate(`/studio/editor?id=${block.entity_id}`);
              } else if (block.type === "brief") {
                navigate(`/studio/briefs?id=${block.entity_id}`);
              }
            }}
          />
        )}
      </main>

      {/* New event modal */}
      {newEventOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-5">
            <h3 className="text-sm font-inter font-semibold text-ink-black mb-4">
              Add Calendar Event
            </h3>
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={newEventForm.title}
                  onChange={(e) => setNewEventForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  placeholder="Campaign launch"
                />
              </div>
              <div>
                <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                  Scheduled Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={newEventForm.scheduled_at}
                  onChange={(e) => setNewEventForm((f) => ({ ...f, scheduled_at: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                />
              </div>
              <div>
                <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                  Channel (optional)
                </label>
                <input
                  type="text"
                  value={newEventForm.channel_key}
                  onChange={(e) => setNewEventForm((f) => ({ ...f, channel_key: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                  placeholder="instagram, wordpress, etc."
                />
              </div>
              <div>
                <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                  Assign to (optional)
                </label>
                <select
                  value={newEventForm.assigned_to}
                  onChange={(e) => setNewEventForm((f) => ({ ...f, assigned_to: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white"
                >
                  <option value="">Unassigned</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.full_name || m.email || "Team Member"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                  Notes
                </label>
                <textarea
                  value={newEventForm.notes}
                  onChange={(e) => setNewEventForm((f) => ({ ...f, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
                  placeholder="Additional details..."
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 mt-5">
              <button
                onClick={() => setNewEventOpen(false)}
                className="px-4 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:bg-soft-grey/30 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateEvent}
                disabled={creating || !newEventForm.title || !newEventForm.scheduled_at}
                className="px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-black/80 transition-colors disabled:opacity-50"
              >
                {creating ? "Creating..." : "Create Event"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CalendarPage() {
  return (
    <BrandConfigProvider>
      <CalendarPageContent />
    </BrandConfigProvider>
  );
}