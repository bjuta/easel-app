import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { audit } from "@/lib/auditLog";

export interface CanvasComment {
  id: number;
  assetId: number;
  authorName: string;
  authorEmail: string | null;
  authorId: string | null;
  body: string;
  canvasX: number;
  canvasY: number;
  resolved: boolean;
  parentId: number | null;
  createdAt: string;
}

/* ── mention detection ── */
export const MENTION_RE = /@([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;

function extractMentions(body: string): string[] {
  const matches = Array.from(body.matchAll(MENTION_RE));
  return [...new Set(matches.map((m) => m[1]))];
}

function rowToComment(row: Record<string, unknown>): CanvasComment {
  return {
    id: row.id as number,
    assetId: row.asset_id as number,
    authorName: (row.author_name as string) || "Anonymous",
    authorEmail: (row.author_email as string | null) ?? null,
    authorId: (row.author_id as string | null) ?? null,
    body: (row.body as string) || "",
    canvasX: (row.canvas_x as number) ?? 0,
    canvasY: (row.canvas_y as number) ?? 0,
    resolved: (row.resolved as boolean) ?? false,
    parentId: (row.parent_id as number | null) ?? null,
    createdAt: (row.created_at as string) || new Date().toISOString(),
  };
}

async function resolveUserIdByEmail(
  email: string,
  organizationId: number | null
): Promise<string | null> {
  if (!organizationId) return null;
  try {
    const { data } = await supabase
      .from("studio_organization_members")
      .select("user_id")
      .eq("organization_id", organizationId)
      .eq("email", email)
      .maybeSingle();
    return data?.user_id || null;
  } catch {
    return null;
  }
}

async function createMentionNotifications({
  body,
  assetId,
  authorName,
  organizationId,
  commentId,
}: {
  body: string;
  assetId: number;
  authorName: string;
  organizationId: number | null;
  commentId: number;
}) {
  const mentions = extractMentions(body);
  if (mentions.length === 0) return;

  for (const email of mentions) {
    const userId = await resolveUserIdByEmail(email, organizationId);
    if (!userId) continue;

    await supabase.from("studio_notifications").insert({
      organization_id: organizationId,
      type: "mention",
      title: `${authorName} mentioned you`,
      body: `In a canvas comment on asset #${assetId}: "${body.slice(0, 120)}${body.length > 120 ? "…" : ""}"`,
      actor_name: authorName,
      actor_email: null,
      asset_id: assetId,
      request_id: null,
      metadata: { comment_id: commentId },
    });
  }
}

export function useCanvasComments(assetId: string | null) {
  const [comments, setComments] = useState<CanvasComment[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchComments = useCallback(async () => {
    if (!assetId) {
      setComments([]);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("studio_canvas_comments")
      .select("*")
      .eq("asset_id", assetId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("[useCanvasComments] fetch error:", error);
    } else if (data) {
      setComments(data.map(rowToComment));
    }
    setLoading(false);
  }, [assetId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  /* ── realtime subscription ── */
  useEffect(() => {
    if (!assetId) return;

    const channel = supabase
      .channel(`canvas-comments-${assetId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "studio_canvas_comments",
          filter: `asset_id=eq.${assetId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newComment = rowToComment(payload.new as Record<string, unknown>);
            setComments((prev) => {
              if (prev.some((c) => c.id === newComment.id)) return prev;
              return [...prev, newComment].sort(
                (a, b) =>
                  new Date(a.createdAt).getTime() -
                  new Date(b.createdAt).getTime()
              );
            });
          } else if (payload.eventType === "UPDATE") {
            const updated = rowToComment(payload.new as Record<string, unknown>);
            setComments((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            );
          } else if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as Record<string, unknown>).id as number;
            setComments((prev) =>
              prev.filter((c) => c.id !== deletedId && c.parentId !== deletedId)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [assetId]);

  const addComment = useCallback(
    async (body: string, canvasX: number, canvasY: number, parentId?: number) => {
      if (!assetId) return null;
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;

      const { data, error } = await supabase
        .from("studio_canvas_comments")
        .insert({
          asset_id: parseInt(assetId, 10),
          author_name: user?.user_metadata?.full_name || "Anonymous",
          author_email: user?.email || null,
          author_id: user?.id || null,
          body,
          canvas_x: canvasX,
          canvas_y: canvasY,
          resolved: false,
          parent_id: parentId || null,
        })
        .select()
        .single();

      if (error) {
        console.error("[useCanvasComments] add error:", error);
        return null;
      }

      const newCommentId = data?.id as number;

      // Audit log
      try {
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        let role = "editor";
        if (currentUser) {
          const { data: m } = await supabase
            .from("studio_organization_members")
            .select("role")
            .eq("user_id", currentUser.id)
            .maybeSingle();
          if (m) role = m.role;
        }
        audit.asset.comment(
          0,
          role,
          assetId,
          user?.user_metadata?.full_name || "Untitled Asset",
          { body: body.slice(0, 200), canvas_x: canvasX, canvas_y: canvasY }
        );
      } catch {
        // ignore audit failures
      }

      // Create mention notifications
      try {
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();
        let orgId: number | null = null;
        try {
          const { data: asset } = await supabase
            .from("studio_assets")
            .select("organization_id")
            .eq("id", assetId)
            .maybeSingle();
          orgId = asset?.organization_id ?? null;
        } catch {
          // ignore
        }

        if (newCommentId) {
          await createMentionNotifications({
            body,
            assetId: parseInt(assetId, 10),
            authorName: currentUser?.user_metadata?.full_name || "Someone",
            organizationId: orgId,
            commentId: newCommentId,
          });
        }
      } catch {
        // ignore mention notification failures
      }

      // Realtime will append the new comment; no need to refetch
      return data;
    },
    [assetId]
  );

  const resolveComment = useCallback(
    async (id: number, resolved: boolean) => {
      const { error } = await supabase
        .from("studio_canvas_comments")
        .update({ resolved })
        .eq("id", id);

      if (!error) {
        setComments((prev) =>
          prev.map((c) => (c.id === id ? { ...c, resolved } : c))
        );
      }
    },
    []
  );

  const deleteComment = useCallback(async (id: number) => {
    const { error } = await supabase
      .from("studio_canvas_comments")
      .delete()
      .eq("id", id);

    if (!error) {
      setComments((prev) =>
        prev.filter((c) => c.id !== id && c.parentId !== id)
      );
    }
  }, []);

  return {
    comments,
    loading,
    fetchComments,
    addComment,
    resolveComment,
    deleteComment,
  };
}