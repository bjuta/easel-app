import { useState, useEffect, useCallback } from "react";
import { TeamCapacityService } from "@/lib/easel-api";

export interface TeamMember {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  role: string | null;
  email: string | null;
}

export interface AssignmentBlock {
  id: string;
  type: "brief" | "asset" | "calendar_event";
  title: string;
  status: string;
  start_at: string;
  end_at: string;
  assigned_to: string;
  entity_id: number;
  pipeline_stage?: string;
  format?: string;
  priority?: string;
  color: string;
}

export function useTeamCapacity(organizationId: number | null) {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [assignments, setAssignments] = useState<AssignmentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTeamCapacity = useCallback(async () => {
    if (!organizationId) {
      setMembers([]);
      setAssignments([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const [{ data: teamMembers }, { data: briefData }, { data: assetData }, { data: calData }] = await Promise.all([
        TeamCapacityService.getMembers(organizationId),
        TeamCapacityService.getAssignedBriefs(organizationId),
        TeamCapacityService.getAssignedAssets(organizationId),
        TeamCapacityService.getAssignedCalendarEvents(organizationId),
      ]);
      setMembers(teamMembers);

      const blocks: AssignmentBlock[] = [];

      for (const b of ((briefData || []) as Record<string, any>[])) {
        const end = b.due_date || new Date(new Date(b.created_at).getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
        blocks.push({
          id: `brief-${b.id}`,
          type: "brief",
          title: b.title,
          status: b.status,
          start_at: b.created_at,
          end_at: end,
          assigned_to: b.assigned_to!,
          entity_id: b.id,
          priority: b.priority || "medium",
          color: b.priority === "urgent" ? "#EF4444" : b.priority === "high" ? "#F97316" : "#F59E0B",
        });
      }

      for (const a of ((assetData || []) as Record<string, any>[])) {
        const start = a.updated_at || new Date().toISOString();
        const end = new Date(new Date(start).getTime() + 5 * 24 * 60 * 60 * 1000).toISOString();
        blocks.push({
          id: `asset-${a.id}`,
          type: "asset",
          title: a.title || "Untitled Asset",
          status: a.pipeline_stage || "draft",
          start_at: start,
          end_at: end,
          assigned_to: a.assigned_to!,
          entity_id: a.id,
          pipeline_stage: a.pipeline_stage || "draft",
          format: a.format || "image",
          color: a.pipeline_stage === "published" ? "#10B981" : a.pipeline_stage === "approved" ? "#8B5CF6" : "#6366F1",
        });
      }

      for (const c of ((calData || []) as Record<string, any>[])) {
        const start = c.scheduled_at;
        const end = c.duration_minutes
          ? new Date(new Date(start).getTime() + c.duration_minutes * 60000).toISOString()
          : new Date(new Date(start).getTime() + 60 * 60 * 1000).toISOString();
        blocks.push({
          id: `cal-${c.id}`,
          type: "calendar_event",
          title: c.title,
          status: c.status || "scheduled",
          start_at: start,
          end_at: end,
          assigned_to: c.assigned_to!,
          entity_id: c.id,
          color: c.event_type === "publish" ? "#F59E0B" : "#6366F1",
        });
      }

      setAssignments(blocks);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Failed to load team capacity");
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    fetchTeamCapacity();
  }, [fetchTeamCapacity]);

  async function reassignEntity(
    blockId: string,
    newAssigneeId: string,
    newStartAt?: string
  ) {
    const [type, idStr] = blockId.split("-");
    const id = Number(idStr);
    if (!organizationId) throw new Error("No organization");

    const updates: Record<string, unknown> = {
      assigned_to: newAssigneeId,
      assigned_at: new Date().toISOString(),
    };
    if (newStartAt) {
      if (type === "brief") {
        updates.due_date = newStartAt;
      } else if (type === "asset") {
        // Keep updated_at as the start; we don't have a separate start date on assets
      } else if (type === "calendar_event") {
        updates.scheduled_at = newStartAt;
      }
    }

    if (type === "brief") {
      const { error: err } = await TeamCapacityService.assignBrief(id, newAssigneeId, newStartAt);
      if (err) throw new Error(err);
    } else if (type === "asset") {
      const { error: err } = await TeamCapacityService.assignAsset(id, newAssigneeId);
      if (err) throw new Error(err);
    } else if (type === "calendar_event") {
      const { error: err } = await TeamCapacityService.assignCalendarEvent(id, newAssigneeId, newStartAt);
      if (err) throw new Error(err);
    } else {
      throw new Error("Unknown entity type");
    }

    await fetchTeamCapacity();
  }

  async function assignBrief(briefId: number, userId: string | null) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await TeamCapacityService.assignBrief(briefId, userId);
    if (err) throw new Error(err);
    await fetchTeamCapacity();
  }

  async function assignAsset(assetId: number, userId: string | null) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await TeamCapacityService.assignAsset(assetId, userId);
    if (err) throw new Error(err);
    await fetchTeamCapacity();
  }

  return {
    members,
    assignments,
    loading,
    error,
    refresh: fetchTeamCapacity,
    reassignEntity,
    assignBrief,
    assignAsset,
  };
}
