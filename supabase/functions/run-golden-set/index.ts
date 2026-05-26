import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json().catch(() => ());
    const { version_id, organization_id } = body;

    if (!version_id || !organization_id) {
      return new Response(
        JSON.stringify({ error: "Missing version_id or organization_id" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch the draft version
    const { data: draftVersion, error: draftErr } = await supabase
      .from("admin_library_versions")
      .select("*")
      .eq("id", version_id)
      .eq("organization_id", organization_id)
      .maybeSingle();

    if (draftErr || !draftVersion) {
      return new Response(
        JSON.stringify({ error: "Version not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch the active version
    const { data: activeVersion, error: activeErr } = await supabase
      .from("admin_library_versions")
      .select("*")
      .eq("status", "active")
      .eq("organization_id", organization_id)
      .maybeSingle();

    if (activeErr) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch active version" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Fetch atoms for both versions
    const { data: draftAtoms } = await supabase
      .from("admin_library_atoms")
      .select("axis, value, confidence, role")
      .eq("version_id", version_id)
      .eq("organization_id", organization_id);

    const { data: activeAtoms } = activeVersion
      ? await supabase
          .from("admin_library_atoms")
          .select("axis, value, confidence, role")
          .eq("version_id", activeVersion.id)
          .eq("organization_id", organization_id)
      : { data: [] };

    // Build comparison maps
    const activeMap = new Map<string, { confidence: number; role: string }>();
    (activeAtoms || []).forEach((a: any) => {
      activeMap.set(`${a.axis}:${a.value}`, { confidence: a.confidence, role: a.role });
    });

    const draftMap = new Map<string, { confidence: number; role: string }>();
    (draftAtoms || []).forEach((a: any) => {
      draftMap.set(`${a.axis}:${a.value}`, { confidence: a.confidence, role: a.role });
    });

    // Calculate changed atoms
    const changedAtoms: Array<{ axis: string; value: string; before: number | null; after: number | null; delta: number }> = [];

    draftMap.forEach((draftVal, key) => {
      const activeVal = activeMap.get(key);
      if (!activeVal) {
        changedAtoms.push({ axis: key.split(":")[0], value: key.split(":")[1], before: null, after: draftVal.confidence, delta: draftVal.confidence });
      } else if (Math.abs(draftVal.confidence - activeVal.confidence) > 0.01) {
        changedAtoms.push({ axis: key.split(":")[0], value: key.split(":")[1], before: activeVal.confidence, after: draftVal.confidence, delta: draftVal.confidence - activeVal.confidence });
      }
    });

    activeMap.forEach((activeVal, key) => {
      if (!draftMap.has(key)) {
        changedAtoms.push({ axis: key.split(":")[0], value: key.split(":")[1], before: activeVal.confidence, after: null, delta: -activeVal.confidence });
      }
    });

    // Group by axis to calculate per-axis diff scores
    const axes = Array.from(new Set([...Array.from(activeMap.keys()), ...Array.from(draftMap.keys())])).map(k => k.split(":")[0]);
    const axisScores = new Map<string, number>();
    
    axes.forEach(axis => {
      const activeKeys = Array.from(activeMap.keys()).filter(k => k.startsWith(`${axis}:`));
      const draftKeys = Array.from(draftMap.keys()).filter(k => k.startsWith(`${axis}:`));
      let totalDiff = 0;
      let count = 0;
      
      [...new Set([...activeKeys, ...draftKeys])].forEach(key => {
        const a = activeMap.get(key)?.confidence ?? 0;
        const d = draftMap.get(key)?.confidence ?? 0;
        totalDiff += Math.abs(d - a);
        count++;
      });
      
      axisScores.set(axis, count > 0 ? totalDiff / count : 0);
    });

    // Map axis scores to domain scores (composition, typography, color, imagery)
    const compositionAxes = ["composition", "layout", "spacing", "grid"];
    const typographyAxes = ["typography_weight", "typography_scale", "font_family", "line_height"];
    const colorAxes = ["palette", "color_scheme", "dominant_color", "accent_color"];
    const imageryAxes = ["imagery", "photo_style", "illustration", "texture"];

    const avg = (axesList: string[]) => {
      const vals = axesList.map(a => axisScores.get(a) ?? 0).filter(v => v > 0);
      return vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0.02;
    };

    const compositionDiff = avg(compositionAxes);
    const typographyDiff = avg(typographyAxes);
    const colorDiff = avg(colorAxes);
    const imageryDiff = avg(imageryAxes);
    const overallDiff = (compositionDiff + typographyDiff + colorDiff + imageryDiff) / 4;

    // Build blockers and warnings
    const blockers: Array<{ id: string; label: string; severity: string }> = [];
    const warnings: Array<{ id: string; label: string; severity: string }> = [];

    if (overallDiff > 0.3) {
      blockers.push({ id: "gs_overall", label: `Overall visual diff ${(overallDiff * 100).toFixed(1)}% exceeds 30% threshold`, severity: "blocker" });
    } else if (overallDiff > 0.15) {
      warnings.push({ id: "gs_overall", label: `Overall visual diff ${(overallDiff * 100).toFixed(1)}% exceeds 15% threshold`, severity: "warning" });
    }

    if (typographyDiff > 0.25) {
      blockers.push({ id: "gs_typography", label: `Typography diff ${(typographyDiff * 100).toFixed(1)}% exceeds 25% threshold`, severity: "blocker" });
    }

    if (colorDiff > 0.2) {
      warnings.push({ id: "gs_color", label: `Color diff ${(colorDiff * 100).toFixed(1)}% exceeds 20% threshold`, severity: "warning" });
    }

    // Insert golden set run record
    const { data: runData, error: runErr } = await supabase
      .from("admin_golden_set_runs")
      .insert({
        organization_id,
        version_id,
        status: "completed",
        composition_diff_score: compositionDiff,
        typography_diff_score: typographyDiff,
        color_diff_score: colorDiff,
        imagery_diff_score: imageryDiff,
        overall_score: overallDiff,
        changed_atoms: changedAtoms.slice(0, 50),
        blockers,
        warnings,
      })
      .select("id")
      .single();

    if (runErr) {
      return new Response(
        JSON.stringify({ error: "Failed to store golden set run", details: runErr }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    // Update version with golden set status
    const goldenStatus = blockers.length > 0 ? "fail" : overallDiff > 0 ? "warning" : "pass";
    await supabase
      .from("admin_library_versions")
      .update({
        golden_set_status: goldenStatus,
        golden_set_run_id: runData.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", version_id)
      .eq("organization_id", organization_id);

    return new Response(
      JSON.stringify({
        id: runData.id,
        status: "completed",
        overall_score: overallDiff,
        composition_diff_score: compositionDiff,
        typography_diff_score: typographyDiff,
        color_diff_score: colorDiff,
        imagery_diff_score: imageryDiff,
        changed_atoms_count: changedAtoms.length,
        blockers_count: blockers.length,
        warnings_count: warnings.length,
        golden_set_status: goldenStatus,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
