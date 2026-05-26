import { MousePointer2 } from "lucide-react";
import type { PresenceUser } from "@/hooks/usePresence";

interface PresenceOverlayProps {
  users: PresenceUser[];
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export function PresenceCursors({ users }: { users: PresenceUser[] }) {
  if (users.length === 0) return null;

  return (
    <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden">
      {users.map((user) => (
        <div
          key={user.userId}
          className="absolute transition-all duration-100"
          style={{
            left: `${user.cursorX}%`,
            top: `${user.cursorY}%`,
            transform: "translate(-2px, -2px)",
          }}
        >
          <MousePointer2
            className="w-4 h-4 drop-shadow-sm"
            style={{ color: user.color }}
          />
          <span
            className="absolute left-3.5 top-3 px-1.5 py-0.5 rounded text-[10px] font-medium text-white whitespace-nowrap shadow-sm"
            style={{ backgroundColor: user.color }}
          >
            {user.name}
          </span>
        </div>
      ))}
    </div>
  );
}

export function PresenceFieldBadge({
  fieldLabel,
  users,
}: {
  fieldLabel: string;
  users: PresenceUser[];
}) {
  const editors = users.filter((u) => u.activeField === fieldLabel);
  if (editors.length === 0) return null;

  return (
    <span className="inline-flex items-center gap-1 ml-2">
      {editors.map((u) => (
        <span
          key={u.userId}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium text-white"
          style={{ backgroundColor: u.color }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"
          />
          {u.name}
        </span>
      ))}
    </span>
  );
}

export default function PresenceOverlay({
  users,
}: PresenceOverlayProps) {
  return <PresenceCursors users={users} />;
}