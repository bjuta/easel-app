import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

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
      // Fetch org members with profiles
      const { data: memData, error: memErr } = await supabase
        .from("studio_organization_members")
        .select("user_id, role")
        .eq("organization_id", organizationId);

      if (memErr) throw memErr;

      const userIds = (memData || []).map((m) => m.user_id);

      let profileMap = new Map<string, { full_name: string; avatar_url: string; email: string }>();
      if (userIds.length > 0) {
        const { data: profData } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, email")
          .in("id", userIds);
        for (const p of profData || []) {
          profileMap.set(p.id, {
            full_name: p.full_name,
            avatar_url: p.avatar_url,
            email: p.email,
          });
        }
      }

      const teamMembers: TeamMember[] = (memData || []).map((m) => {
        const prof = profileMap.get(m.user_id);
        return {
          id: m.user_id,
          full_name: prof?.full_name || prof?.email || "Team Member",
          avatar_url: prof?.avatar_url || null,
          role: m.role || "member",
          email: prof?.email || null,
        };
      });
      setMembers(teamMembers);

      // Fetch assigned briefs
      const { data: briefData } = await supabase
        .from("studio_brief_requests")
        .select("id, title, status, assigned_to, created_at, due_date, priority, format")
        .eq("organization_id", organizationId)
        .not("assigned_to", "is", null);

      // Fetch assigned assets
      const { data: assetData } = await supabase
        .from("studio_assets")
        .select("id, title, pipeline_stage, assigned_to, updated_at, format")
        .eq("organization_id", organizationId)
        .not("assigned_to", "is", null);

      // Fetch assigned calendar events
      const { data: calData } = await supabase
        .from("studio_content_calendar_events")
        .select("id, title, assigned_to, scheduled_at, duration_minutes, status, event_type")
        .eq("organization_id", organizationId)
        .not("assigned_to", "is", null);

      const blocks: AssignmentBlock[] = [];

      for (const b of briefData || []) {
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

      for (const a of assetData || []) {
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

      for (const c of calData || []) {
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

    let table = "";
    if (type === "brief") table = "studio_brief_requests";
    else if (type === "asset") table = "studio_assets";
    else if (type === "calendar_event") table = "studio_content_calendar_events";
    else throw new Error("Unknown entity type");

    const { error: err } = await supabase
      .from(table)
      .update(updates)
      .eq("id", id)
      .eq("organization_id", organizationId);

    if (err) throw err;
    await fetchTeamCapacity();
  }

  async function assignBrief(briefId: number, userId: string | null) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await supabase
      .from("studio_brief_requests")
      .update({
        assigned_to: userId,
        assigned_at: userId ? new Date().toISOString() : null,
      })
      .eq("id", briefId)
      .eq("organization_id", organizationId);
    if (err) throw err;
    await fetchTeamCapacity();
  }

  async function assignAsset(assetId: number, userId: string | null) {
    if (!organizationId) throw new Error("No organization");
    const { error: err } = await supabase
      .from("studio_assets")
      .update({
        assigned_to: userId,
        assigned_at: userId ? new Date().toISOString() : null,
      })
      .eq("id", assetId)
      .eq("organization_id", organizationId);
    if (err) throw err;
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