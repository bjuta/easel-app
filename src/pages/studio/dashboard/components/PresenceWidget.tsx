import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Circle,
  ArrowRight,
  FileEdit,
  Eye,
  Clock,
  Loader2,
} from "lucide-react";
import { useOrgPresence, type PresenceUser } from "@/hooks/usePresence";

interface PresenceWidgetProps {
  organizationId: string | number | null | undefined;
}

function timeSince(ms: number): string {
  const seconds = Math.floor((Date.now() - ms) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 120) return "1m ago";
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function ActivityItem({ user }: { user: PresenceUser }) {
  const isActive = Date.now() - user.lastSeen < 30000;
  const activity = user.workingOn;

  return (
    <div className="flex items-start gap-2.5 py-2">
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5 shadow-sm"
        style={{ backgroundColor: user.color }}
      >
        {user.name.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-ink-black truncate">{user.name}</span>
          <Circle
            className={`w-1.5 h-1.5 shrink-0 ${isActive ? "fill-easel-green text-easel-green" : "fill-soft-grey text-soft-grey"}`}
          />
        </div>
        {activity?.assetTitle && (
          <div className="flex items-center gap-1 mt-0.5">
            <FileEdit className="w-3 h-3 text-metadata-grey shrink-0" />
            <span className="text-[11px] text-metadata-grey truncate">
              {activity.assetTitle}
            </span>
          </div>
        )}
        {activity?.field && (
          <div className="flex items-center gap-1">
            <Eye className="w-3 h-3 text-metadata-grey shrink-0" />
            <span className="text-[10px] text-metadata-grey capitalize">
              {activity.field.replace(/_/g, " ")}
            </span>
          </div>
        )}
        <div className="flex items-center gap-1 mt-0.5">
          <Clock className="w-3 h-3 text-metadata-grey shrink-0" />
          <span className="text-[10px] text-metadata-grey">{timeSince(user.lastSeen)}</span>
        </div>
      </div>
      {activity?.assetId && (
        <Link
          to={`/studio/editor?asset=${activity.assetId}`}
          className="shrink-0 mt-0.5 text-metadata-grey hover:text-easel-green transition-colors"
        >
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function PresenceWidget({ organizationId }: PresenceWidgetProps) {
  const { users } = useOrgPresence(organizationId);
  const [expanded, setExpanded] = useState(true);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const onlineUsers = users.filter((u) => Date.now() - u.lastSeen < 120000);
  const awayUsers = users.filter((u) => Date.now() - u.lastSeen >= 120000);

  if (!organizationId) {
    return (
      <div className="bg-white rounded-lg border border-soft-grey p-4">
        <div className="flex items-center gap-2 mb-2">
          <Users className="w-4 h-4 text-metadata-grey" />
          <h3 className="font-inter text-sm font-medium text-ink-black">Team Activity</h3>
        </div>
        <p className="text-xs text-metadata-grey">Select an organization to see live team presence.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-soft-grey overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between p-4 hover:bg-paper/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <Users className="w-4 h-4 text-easel-green" />
            {onlineUsers.length > 0 && (
              <span className="absolute -top-1 -right-1 w-2 h-2 bg-easel-green rounded-full border border-white" />
            )}
          </div>
          <h3 className="font-inter text-sm font-medium text-ink-black">Team Activity</h3>
        </div>
        <div className="flex items-center gap-2">
          {onlineUsers.length > 0 && (
            <span className="text-[10px] font-medium text-easel-green bg-easel-green/10 px-1.5 py-0.5 rounded-full">
              {onlineUsers.length} online
            </span>
          )}
          <ArrowRight
            className={`w-3.5 h-3.5 text-metadata-grey transition-transform ${expanded ? "rotate-90" : ""}`}
          />
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4">
          {users.length === 0 ? (
            <div className="py-4 text-center">
              <Users className="w-5 h-5 text-soft-grey mx-auto mb-1.5" />
              <p className="text-xs text-metadata-grey">No team members active</p>
              <p className="text-[11px] text-metadata-grey mt-0.5">
                When teammates open the editor, their activity will appear here.
              </p>
            </div>
          ) : (
            <>
              {onlineUsers.length > 0 && (
                <div className="border-b border-soft-grey pb-2 mb-2">
                  <p className="text-[10px] font-medium text-metadata-grey uppercase tracking-wider mb-1">
                    Currently Editing
                  </p>
                  <div className="space-y-0.5">
                    {onlineUsers.map((u) => (
                      <ActivityItem key={u.userId} user={u} />
                    ))}
                  </div>
                </div>
              )}
              {awayUsers.length > 0 && (
                <div>
                  <p className="text-[10px] font-medium text-metadata-grey uppercase tracking-wider mb-1">
                    Recently Active
                  </p>
                  <div className="space-y-0.5 opacity-70">
                    {awayUsers.map((u) => (
                      <ActivityItem key={u.userId} user={u} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}