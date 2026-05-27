import { useState, useCallback } from "react";
import {
  Save,
  Loader2,
  CheckCircle2,
  Plus,
  Trash2,
  GripVertical,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

/* ─── Types ───────────────────────────────────────────────────────── */

interface PageSection {
  id: string;
  type: string;
  label: string;
  data: Record<string, unknown>;
}

interface PageSectionEditorProps {
  slug: string;
  title: string;
  sections: PageSection[];
  onSave: (sections: PageSection[]) => Promise<void>;
  saving?: boolean;
}

/* ─── Helpers ─────────────────────────────────────────────────────── */

function getSectionIcon(type: string): string {
  const map: Record<string, string> = {
    hero: "🎯",
    features: "✨",
    stats: "📊",
    statsBar: "📊",
    testimonials: "💬",
    faq: "❓",
    problem: "🔍",
    voices: "🗣️",
    philosophy: "💡",
    craft: "🔧",
    values: "🌿",
    final_cta: "🚀",
    cta: "🚀",
    logoBar: "🏷️",
  };
  return map[type] || "📄";
}

function getSectionLabel(type: string): string {
  const map: Record<string, string> = {
    hero: "Hero Section",
    features: "Feature Grid",
    stats: "Stats Bar",
    statsBar: "Stats Bar",
    testimonials: "Testimonials",
    faq: "FAQ Accordion",
    problem: "Problem Statement",
    voices: "Voices / Quotes",
    philosophy: "Philosophy",
    craft: "The Craft",
    values: "Brand Values",
    final_cta: "Final Call-to-Action",
    cta: "Final Call-to-Action",
    logoBar: "Trust Bar",
  };
  return map[type] || type;
}

function makeSection(type: string, label: string, slug: string): PageSection {
  const base: PageSection = { id: `${type}-${Date.now()}`, type, label, data: {} };

  switch (type) {
    // ─── Home page hero ─────────────────────────────────────────────
    case "hero":
      if (slug === "home") {
        base.data = {
          badge: "",
          headline: "",
          headlineAccent: "",
          subheadline: "",
          primaryCta: "",
          secondaryCta: "",
          tertiaryCta: "",
          stats: [] as { value: string; label: string }[],
        };
      } else {
        base.data = {
          badge: "",
          headline: "",
          headlineAccent: "",
          subheadline: "",
        };
      }
      break;

    // ─── Home features ──────────────────────────────────────────────
    case "features":
      base.data = {
        sectionTitle: "",
        sectionSubtitle: "",
        features: [] as Record<string, string>[],
      };
      break;

    // ─── Home stats bar ─────────────────────────────────────────────
    case "statsBar":
      base.data = {
        stats: [] as Record<string, string>[],
      };
      break;

    // ─── Home testimonials ──────────────────────────────────────────
    case "testimonials":
      base.data = {
        sectionTitle: "",
        quotes: [] as Record<string, string>[],
      };
      break;

    // ─── Home FAQ ───────────────────────────────────────────────────
    case "faq":
      base.data = {
        sectionTitle: "",
        faqs: [] as Record<string, string>[],
      };
      break;

    // ─── About problem ──────────────────────────────────────────────
    case "problem":
      base.data = {
        title: "",
        paragraphs: [] as string[],
      };
      break;

    // ─── About philosophy ───────────────────────────────────────────
    case "philosophy":
      base.data = {
        sectionTitle: "",
        sectionSubtitle: "",
        pillars: [] as Record<string, string>[],
      };
      break;

    // ─── About craft ────────────────────────────────────────────────
    case "craft":
      base.data = {
        title: "",
        paragraphs: [] as string[],
        stats: [] as Record<string, string>[],
      };
      break;

    // ─── About voices ───────────────────────────────────────────────
    case "voices":
      base.data = {
        sectionTitle: "",
        sectionSubtitle: "",
        quotes: [] as Record<string, string>[],
      };
      break;

    // ─── About values ───────────────────────────────────────────────
    case "values":
      base.data = {
        sectionTitle: "",
        sectionSubtitle: "",
        values: [] as Record<string, string>[],
      };
      break;

    // ─── Final CTA (both pages) ─────────────────────────────────────
    case "final_cta":
    case "cta":
      base.data = {
        headline: "",
        subheadline: "",
        primaryCta: "",
        secondaryCta: "",
      };
      break;

    // ─── Logo bar ───────────────────────────────────────────────────
    case "logoBar":
      base.data = {
        label: "",
        logos: [] as string[],
      };
      break;

    default:
      base.data = {};
  }
  return base;
}

/* ─── Reusable field helpers ──────────────────────────────────────── */

function TextField({
  label,
  value,
  onChange,
  placeholder,
  rows,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  const Input = rows ? "textarea" : "input";
  return (
    <div className="mb-3">
      <label className="block text-[11px] font-inter font-medium text-ink-black mb-1">
        {label}
      </label>
      <Input
        type={rows ? undefined : "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full px-3 py-2 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black transition-colors resize-none"
      />
    </div>
  );
}

function ListItemEditor({
  items,
  onChange,
  fields,
  addLabel,
}: {
  items: Record<string, string>[];
  onChange: (items: Record<string, string>[]) => void;
  fields: { key: string; label: string; placeholder: string; rows?: number }[];
  addLabel: string;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, idx) => (
        <div
          key={idx}
          className="p-3 rounded-lg border border-soft-grey bg-paper/40 relative group"
        >
          <button
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            className="absolute top-2 right-2 p-1 rounded-md text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
            title="Remove"
          >
            <Trash2 className="w-3 h-3" />
          </button>
          <p className="text-[10px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-2">
            Item {idx + 1}
          </p>
          {fields.map((f) => (
            <div key={f.key} className="mb-2 last:mb-0">
              <label className="block text-[10px] font-inter text-metadata-grey mb-0.5">
                {f.label}
              </label>
              {f.rows ? (
                <textarea
                  value={item[f.key] || ""}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], [f.key]: e.target.value };
                    onChange(next);
                  }}
                  placeholder={f.placeholder}
                  rows={f.rows}
                  className="w-full px-2.5 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black transition-colors resize-none"
                />
              ) : (
                <input
                  type="text"
                  value={item[f.key] || ""}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...next[idx], [f.key]: e.target.value };
                    onChange(next);
                  }}
                  placeholder={f.placeholder}
                  className="w-full px-2.5 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black transition-colors"
                />
              )}
            </div>
          ))}
        </div>
      ))}
      <button
        onClick={() => onChange([...items, Object.fromEntries(fields.map((f) => [f.key, ""]))])}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-dashed border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:border-ink-black hover:bg-paper transition-colors"
      >
        <Plus className="w-3 h-3" />
        {addLabel}
      </button>
    </div>
  );
}

function StringListEditor({
  items,
  onChange,
  addLabel,
  placeholder,
}: {
  items: string[];
  onChange: (items: string[]) => void;
  addLabel: string;
  placeholder: string;
}) {
  return (
    <div className="space-y-2">
      {items.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <input
            type="text"
            value={item}
            onChange={(e) => {
              const next = [...items];
              next[idx] = e.target.value;
              onChange(next);
            }}
            placeholder={placeholder}
            className="flex-1 px-2.5 py-1.5 rounded-md border border-soft-grey bg-white text-xs font-inter text-ink-black placeholder:text-metadata-grey focus:outline-none focus:border-ink-black transition-colors"
          />
          <button
            onClick={() => onChange(items.filter((_, i) => i !== idx))}
            className="p-1 rounded-md text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors"
            title="Remove"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      ))}
      <button
        onClick={() => onChange([...items, ""])}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-dashed border-soft-grey text-xs font-inter text-metadata-grey hover:text-ink-black hover:border-ink-black hover:bg-paper transition-colors"
      >
        <Plus className="w-3 h-3" />
        {addLabel}
      </button>
    </div>
  );
}

/* ─── Section form renderer ───────────────────────────────────────── */

function SectionForm({
  section,
  onChange,
  slug,
}: {
  section: PageSection;
  onChange: (data: Record<string, unknown>) => void;
  slug: string;
}) {
  const d = section.data || {};

  const update = useCallback(
    (key: string, value: unknown) => {
      onChange({ ...d, [key]: value });
    },
    [d, onChange]
  );

  switch (section.type) {
    // ─── HERO (both pages) ─────────────────────────────────────────
    case "hero":
      return (
        <div className="space-y-1">
          <TextField label="Badge Text" value={String(d.badge || "")} onChange={(v) => update("badge", v)} placeholder="e.g. AI Strategy — Now Live" />
          <TextField label="Headline" value={String(d.headline || "")} onChange={(v) => update("headline", v)} placeholder="Main hero headline" />
          {slug === "home" && (
            <TextField label="Headline Accent" value={String(d.headlineAccent || "")} onChange={(v) => update("headlineAccent", v)} placeholder="Accent part of headline" />
          )}
          <TextField label="Subheadline" value={String(d.subheadline || "")} onChange={(v) => update("subheadline", v)} placeholder="Supporting text below headline" rows={3} />
          {slug === "home" && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <TextField label="Primary CTA Text" value={String(d.primaryCta || "")} onChange={(v) => update("primaryCta", v)} placeholder="e.g. Start free trial" />
                <TextField label="Secondary CTA Text" value={String(d.secondaryCta || "")} onChange={(v) => update("secondaryCta", v)} placeholder="e.g. Watch demo" />
              </div>
              <TextField label="Tertiary CTA Text" value={String(d.tertiaryCta || "")} onChange={(v) => update("tertiaryCta", v)} placeholder="e.g. Try it now" />
              <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
                Stats
              </label>
              <ListItemEditor
                items={(d.stats as Record<string, string>[]) || []}
                onChange={(v) => update("stats", v)}
                fields={[
                  { key: "value", label: "Value", placeholder: "e.g. 70%" },
                  { key: "label", label: "Label", placeholder: "e.g. Faster production" },
                ]}
                addLabel="Add Stat"
              />
            </>
          )}
        </div>
      );

    // ─── FEATURES (home) ───────────────────────────────────────────
    case "features":
      return (
        <div className="space-y-1">
          <TextField label="Section Title" value={String(d.sectionTitle || "")} onChange={(v) => update("sectionTitle", v)} placeholder="e.g. One studio. Every workflow." />
          <TextField label="Section Subtitle" value={String(d.sectionSubtitle || "")} onChange={(v) => update("sectionSubtitle", v)} placeholder="Supporting text" rows={2} />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Feature Items
          </label>
          <ListItemEditor
            items={(d.features as Record<string, string>[]) || []}
            onChange={(v) => update("features", v)}
            fields={[
              { key: "icon", label: "Icon (Lucide name)", placeholder: "e.g. pen-tool" },
              { key: "title", label: "Title", placeholder: "Feature name" },
              { key: "description", label: "Description", placeholder: "What this feature does", rows: 2 },
              { key: "stat", label: "Stat Value", placeholder: "e.g. 3 min" },
              { key: "statLabel", label: "Stat Label", placeholder: "e.g. per asset vs. 45 min" },
              { key: "color", label: "Accent Color", placeholder: "e.g. #c45d3a" },
            ]}
            addLabel="Add Feature"
          />
        </div>
      );

    // ─── STATS BAR (home) ──────────────────────────────────────────
    case "statsBar":
      return (
        <div className="space-y-1">
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Stat Items
          </label>
          <ListItemEditor
            items={(d.stats as Record<string, string>[]) || []}
            onChange={(v) => update("stats", v)}
            fields={[
              { key: "icon", label: "Icon (Lucide name)", placeholder: "e.g. clock" },
              { key: "value", label: "Value", placeholder: "e.g. 3 min" },
              { key: "label", label: "Label", placeholder: "e.g. Average time per asset" },
            ]}
            addLabel="Add Stat"
          />
        </div>
      );

    // ─── TESTIMONIALS (home) ───────────────────────────────────────
    case "testimonials":
      return (
        <div className="space-y-1">
          <TextField label="Section Title" value={String(d.sectionTitle || "")} onChange={(v) => update("sectionTitle", v)} placeholder="e.g. Loved by teams who care about taste" />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Testimonial Quotes
          </label>
          <ListItemEditor
            items={(d.quotes as Record<string, string>[]) || []}
            onChange={(v) => update("quotes", v)}
            fields={[
              { key: "quote", label: "Quote", placeholder: "Testimonial text", rows: 3 },
              { key: "author", label: "Author Name", placeholder: "Full name" },
              { key: "role", label: "Author Role", placeholder: "e.g. Creative Director, Company" },
            ]}
            addLabel="Add Testimonial"
          />
        </div>
      );

    // ─── FAQ (home) ────────────────────────────────────────────────
    case "faq":
      return (
        <div className="space-y-1">
          <TextField label="Section Title" value={String(d.sectionTitle || "")} onChange={(v) => update("sectionTitle", v)} placeholder="e.g. Questions? Answered." />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            FAQ Items
          </label>
          <ListItemEditor
            items={(d.faqs as Record<string, string>[]) || []}
            onChange={(v) => update("faqs", v)}
            fields={[
              { key: "q", label: "Question", placeholder: "The question" },
              { key: "a", label: "Answer", placeholder: "The answer", rows: 3 },
            ]}
            addLabel="Add FAQ"
          />
        </div>
      );

    // ─── PROBLEM (about) ───────────────────────────────────────────
    case "problem":
      return (
        <div className="space-y-1">
          <TextField label="Title" value={String(d.title || "")} onChange={(v) => update("title", v)} placeholder="e.g. Creative teams were drowning" />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Paragraphs
          </label>
          <StringListEditor
            items={(d.paragraphs as string[]) || []}
            onChange={(v) => update("paragraphs", v)}
            addLabel="Add Paragraph"
            placeholder="Paragraph text..."
          />
        </div>
      );

    // ─── PHILOSOPHY (about) ────────────────────────────────────────
    case "philosophy":
      return (
        <div className="space-y-1">
          <TextField label="Section Title" value={String(d.sectionTitle || "")} onChange={(v) => update("sectionTitle", v)} placeholder="e.g. Four principles" />
          <TextField label="Section Subtitle" value={String(d.sectionSubtitle || "")} onChange={(v) => update("sectionSubtitle", v)} placeholder="Supporting text" rows={2} />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Pillars
          </label>
          <ListItemEditor
            items={(d.pillars as Record<string, string>[]) || []}
            onChange={(v) => update("pillars", v)}
            fields={[
              { key: "icon", label: "Icon (Lucide name)", placeholder: "e.g. feather" },
              { key: "title", label: "Title", placeholder: "Pillar name" },
              { key: "description", label: "Description", placeholder: "Pillar description", rows: 2 },
            ]}
            addLabel="Add Pillar"
          />
        </div>
      );

    // ─── CRAFT (about) ─────────────────────────────────────────────
    case "craft":
      return (
        <div className="space-y-1">
          <TextField label="Title" value={String(d.title || "")} onChange={(v) => update("title", v)} placeholder="e.g. We sweat the details" />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Paragraphs
          </label>
          <StringListEditor
            items={(d.paragraphs as string[]) || []}
            onChange={(v) => update("paragraphs", v)}
            addLabel="Add Paragraph"
            placeholder="Paragraph text..."
          />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Stats
          </label>
          <ListItemEditor
            items={(d.stats as Record<string, string>[]) || []}
            onChange={(v) => update("stats", v)}
            fields={[
              { key: "num", label: "Number", placeholder: "e.g. 140+" },
              { key: "label", label: "Label", placeholder: "e.g. Animation reviews" },
            ]}
            addLabel="Add Stat"
          />
        </div>
      );

    // ─── VOICES (about) ────────────────────────────────────────────
    case "voices":
      return (
        <div className="space-y-1">
          <TextField label="Section Title" value={String(d.sectionTitle || "")} onChange={(v) => update("sectionTitle", v)} placeholder="e.g. The people who use Easel" />
          <TextField label="Section Subtitle" value={String(d.sectionSubtitle || "")} onChange={(v) => update("sectionSubtitle", v)} placeholder="Supporting text" rows={2} />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Voice Quotes
          </label>
          <ListItemEditor
            items={(d.quotes as Record<string, string>[]) || []}
            onChange={(v) => update("quotes", v)}
            fields={[
              { key: "quote", label: "Quote", placeholder: "Quote text", rows: 2 },
              { key: "name", label: "Name", placeholder: "Full name" },
              { key: "role", label: "Role", placeholder: "e.g. Creative Director, Company" },
            ]}
            addLabel="Add Voice"
          />
        </div>
      );

    // ─── VALUES (about) ────────────────────────────────────────────
    case "values":
      return (
        <div className="space-y-1">
          <TextField label="Section Title" value={String(d.sectionTitle || "")} onChange={(v) => update("sectionTitle", v)} placeholder="e.g. What we stand for" />
          <TextField label="Section Subtitle" value={String(d.sectionSubtitle || "")} onChange={(v) => update("sectionSubtitle", v)} placeholder="Supporting text" rows={2} />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Value Items
          </label>
          <ListItemEditor
            items={(d.values as Record<string, string>[]) || []}
            onChange={(v) => update("values", v)}
            fields={[
              { key: "icon", label: "Icon (Lucide name)", placeholder: "e.g. globe" },
              { key: "title", label: "Value Title", placeholder: "e.g. Craft over speed" },
              { key: "description", label: "Description", placeholder: "Explain this value", rows: 2 },
            ]}
            addLabel="Add Value"
          />
        </div>
      );

    // ─── FINAL CTA (both pages) ────────────────────────────────────
    case "final_cta":
    case "cta":
      return (
        <div className="space-y-1">
          <TextField label="Headline" value={String(d.headline || "")} onChange={(v) => update("headline", v)} placeholder="e.g. Ready to start?" />
          <TextField label="Subheadline" value={String(d.subheadline || "")} onChange={(v) => update("subheadline", v)} placeholder="Supporting text..." rows={3} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <TextField label="Primary CTA Text" value={String(d.primaryCta || "")} onChange={(v) => update("primaryCta", v)} placeholder="e.g. Start free trial" />
            <TextField label="Secondary CTA Text" value={String(d.secondaryCta || "")} onChange={(v) => update("secondaryCta", v)} placeholder="e.g. Explore features" />
          </div>
        </div>
      );

    // ─── LOGO BAR ──────────────────────────────────────────────────
    case "logoBar":
      return (
        <div className="space-y-1">
          <TextField label="Label" value={String(d.label || "")} onChange={(v) => update("label", v)} placeholder="e.g. Trusted by creative teams at" />
          <label className="block text-[11px] font-inter font-medium text-ink-black mb-1 mt-2">
            Logo Names
          </label>
          <StringListEditor
            items={(d.logos as string[]) || []}
            onChange={(v) => update("logos", v)}
            addLabel="Add Logo Name"
            placeholder="Company name..."
          />
        </div>
      );

    default:
      return (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
          <p className="text-xs font-inter text-amber-700">
            Unknown section type: <code className="font-mono">{section.type}</code>
          </p>
          <p className="text-[11px] font-inter text-amber-600 mt-1">
            Edit this section as raw JSON in the database admin, or contact support.
          </p>
        </div>
      );
  }
}

/* ─── Main component ──────────────────────────────────────────────── */

export default function PageSectionEditor({
  slug,
  title,
  sections: initialSections,
  onSave,
  saving: externalSaving,
}: PageSectionEditorProps) {
  const [sections, setSections] = useState<PageSection[]>(initialSections);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(initialSections.map((s) => s.id))
  );
  const [dirty, setDirty] = useState(false);

  const hasChanged = dirty || JSON.stringify(sections) !== JSON.stringify(initialSections);

  const handleSave = async () => {
    setSaving(true);
    await onSave(sections);
    setSaving(false);
    setSaved(true);
    setDirty(false);
    setTimeout(() => setSaved(false), 2000);
  };

  const updateSection = (id: string, data: Record<string, unknown>) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, data } : s)));
    setDirty(true);
    setSaved(false);
  };

  const moveSection = (id: string, direction: "up" | "down") => {
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      if (idx < 0) return prev;
      const newIdx = direction === "up" ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[newIdx]] = [next[newIdx], next[idx]];
      return next;
    });
    setDirty(true);
  };

  const removeSection = (id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
    setDirty(true);
  };

  const addSection = (type: string) => {
    const newSection = makeSection(type, getSectionLabel(type), slug);
    setSections((prev) => [...prev, newSection]);
    setExpanded((prev) => new Set(prev).add(newSection.id));
    setDirty(true);
  };

  const toggleExpand = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const availableTypes =
    slug === "home"
      ? ["hero", "logoBar", "features", "statsBar", "testimonials", "faq", "cta"]
      : ["hero", "problem", "philosophy", "craft", "voices", "values", "cta"];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-garamond text-lg font-semibold text-ink-black">
            {title}
          </h2>
          <p className="text-xs text-metadata-grey font-inter mt-0.5">
            Edit page sections below. Changes are staged until you click Save.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-inter text-green-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Saved
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving || externalSaving || !hasChanged}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-ink-black text-white rounded-lg text-xs font-inter font-medium hover:bg-soft-black transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            {saving || externalSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : saved ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            {saving || externalSaving ? "Saving..." : saved ? "Saved" : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-3">
        {sections.map((section, idx) => {
          const isExpanded = expanded.has(section.id);
          return (
            <div
              key={section.id}
              className="bg-white rounded-xl border border-soft-grey overflow-hidden"
            >
              {/* Section header */}
              <div className="flex flex-wrap items-center gap-2 px-4 py-3 bg-paper/30 border-b border-soft-grey/60">
                <GripVertical className="w-3.5 h-3.5 text-metadata-grey shrink-0 hidden sm:block" />
                <span className="text-sm">{getSectionIcon(section.type)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-inter font-medium text-ink-black truncate">
                    {section.label || getSectionLabel(section.type)}
                  </p>
                  <p className="text-[10px] font-inter text-metadata-grey">
                    {section.type} · Section {idx + 1}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    onClick={() => moveSection(section.id, "up")}
                    disabled={idx === 0}
                    className="p-1 rounded-md text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-30"
                    title="Move up"
                  >
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => moveSection(section.id, "down")}
                    disabled={idx === sections.length - 1}
                    className="p-1 rounded-md text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors disabled:opacity-30"
                    title="Move down"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => toggleExpand(section.id)}
                    className="p-1.5 rounded-md text-metadata-grey hover:text-ink-black hover:bg-paper transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => removeSection(section.id)}
                    className="p-1 rounded-md text-metadata-grey hover:text-red-500 hover:bg-red-50 transition-colors"
                    title="Remove section"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Section form */}
              {isExpanded && (
                <div className="p-4">
                  <SectionForm
                    section={section}
                    onChange={(data) => updateSection(section.id, data)}
                    slug={slug}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add section */}
      <div className="bg-white rounded-xl border border-dashed border-soft-grey p-4">
        <p className="text-[11px] font-inter font-medium text-metadata-grey uppercase tracking-wider mb-3">
          Add Section
        </p>
        <div className="flex flex-wrap gap-2">
          {availableTypes.map((type) => (
            <button
              key={type}
              onClick={() => addSection(type)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-soft-grey bg-paper text-xs font-inter text-ink-black hover:border-ink-black hover:bg-white transition-colors"
            >
              <Plus className="w-3 h-3" />
              {getSectionLabel(type)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}