import { useEffect, useMemo, useState } from "react";
import type { EditorState } from "../page";
import AIGenerateButton from "@/components/feature/AIGenerateButton";
import AssetPickerModal from "./AssetPickerModal";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { FolderOpen } from "lucide-react";
import {
  buildHeadlinePromptGeneric,
  buildSublinePromptGeneric,
  buildCtaPromptGeneric,
  buildRankedItemsPromptGeneric,
  type ContentType,
  type CompositionType,
} from "@/types/workspace";

interface CompositionEditorProps {
  state: EditorState;
}

function RankBadge({ index }: { index: number }) {
  return (
    <span className="mt-1.5 w-5 h-5 rounded-full bg-ink-black/5 flex items-center justify-center text-[10px] font-inter font-semibold text-metadata-grey shrink-0">
      {index + 1}
    </span>
  );
}

function FieldLabel({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-1.5">
      <label className="block text-xs font-inter font-medium text-ink-black">
        {children}
      </label>
      {action}
    </div>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  size = "sm",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  size?: "sm" | "md";
}) {
  const cls = size === "md" ? "text-sm" : "text-xs";
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full px-3 py-2 rounded-md border border-soft-grey ${cls} font-inter text-ink-black focus:outline-none focus:border-easel-green`}
    />
  );
}

function TextArea({
  value,
  onChange,
  placeholder,
  rows = 4,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full px-3 py-2 rounded-md border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
    />
  );
}

function AddButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="text-[11px] text-easel-green font-inter hover:underline mt-1 cursor-pointer">
      {label}
    </button>
  );
}

function RemoveButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="mt-1.5 text-metadata-grey hover:text-red-500 text-xs px-1 cursor-pointer">
      &times;
    </button>
  );
}

function ItemImageInput({
  url,
  onChange,
  placeholder = "Image URL...",
  onPickFromLibrary,
}: {
  url: string;
  onChange: (v: string) => void;
  placeholder?: string;
  onPickFromLibrary: () => void;
}) {
  return (
    <div className="flex items-center gap-2 mt-1">
      {url && (
        <img
          src={url}
          alt=""
          className="w-6 h-6 rounded object-cover border border-soft-grey shrink-0"
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
      )}
      <input
        type="text"
        value={url}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="flex-1 px-2 py-1 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey focus:outline-none focus:border-easel-green"
      />
      <button
        onClick={onPickFromLibrary}
        className="shrink-0 flex items-center gap-1 px-2 py-1 rounded border border-soft-grey text-[10px] font-inter text-metadata-grey hover:text-ink-black hover:border-easel-green/40 hover:bg-easel-green/5 transition-colors cursor-pointer"
        title="Browse media library"
      >
        <FolderOpen className="w-3 h-3" />
      </button>
    </div>
  );
}

function useMetaList(state: EditorState) {
  const { metadata, setMetadata } = state;

  function update(index: number, value: string) {
    const next = [...metadata];
    next[index] = value;
    setMetadata(next);
  }

  function remove(index: number) {
    setMetadata(metadata.filter((_, i) => i !== index));
    const nextImages = [...state.itemImages];
    nextImages.splice(index, 1);
    state.setItemImages(nextImages);
  }

  function add() {
    setMetadata([...metadata, ""]);
  }

  return { items: metadata, update, remove, add };
}

export default function CompositionEditor({ state }: CompositionEditorProps) {
  const {
    compositionType,
    headline,
    setHeadline,
    subline,
    setSubline,
    cta,
    setCta,
    setMetadata,
    itemImages,
    setItemImages,
    useBrandVoice,
    entityType,
    primaryIntent,
  } = state;

  const contentType = (entityType || "article") as ContentType;
  const intentKey = (primaryIntent || "Introduce") as any;
  const composition = (compositionType || "editorial_split") as CompositionType;

  const { organizationId } = useBrandConfig();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTargetIndex, setPickerTargetIndex] = useState<number | null>(null);

  function updateItemImage(index: number, url: string) {
    const next = [...itemImages];
    next[index] = url;
    setItemImages(next);
  }

  function openPickerForIndex(index: number) {
    setPickerTargetIndex(index);
    setPickerOpen(true);
  }

  function handlePickAsset(url: string) {
    if (pickerTargetIndex !== null) {
      updateItemImage(pickerTargetIndex, url);
    }
    setPickerOpen(false);
    setPickerTargetIndex(null);
  }

  const meta = useMetaList(state);

  useEffect(() => {
    if (
      (composition === "new_arrivals_grid" && meta.items.length < 4) ||
      (composition === "object_grid" && meta.items.length < 6)
    ) {
      const needed = composition === "new_arrivals_grid" ? 4 : 6;
      const filler = Array.from({ length: needed - meta.items.length }, () => "");
      setMetadata([...meta.items, ...filler]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composition]);

  const headlinePrompt = useMemo(
    () => buildHeadlinePromptGeneric(contentType, intentKey, composition, headline),
    [contentType, intentKey, composition, headline]
  );
  const sublinePrompt = useMemo(
    () => buildSublinePromptGeneric(contentType, intentKey, composition, headline, subline),
    [contentType, intentKey, composition, headline, subline]
  );
  const ctaPrompt = useMemo(
    () => buildCtaPromptGeneric(contentType, intentKey, composition, cta),
    [contentType, intentKey, composition, cta]
  );

  switch (composition) {
    case "numbered_list": {
      const listItems = meta.items.length ? meta.items : [""];
      const maxItems = 10;
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={
              <AIGenerateButton fieldLabel="Headline" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />
            }>Headline</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="List or chart title" size="md" />
          </div>
          <div>
            <FieldLabel action={
              <AIGenerateButton fieldLabel="Subline" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />
            }>Subline</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Short description" />
          </div>
          <div>
            <FieldLabel action={
              <AIGenerateButton
                fieldLabel="All Ranked Items"
                prompt={buildRankedItemsPromptGeneric(contentType, intentKey, headline, subline, Math.min(listItems.length || 5, 10))}
                onAccept={(text) => {
                  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
                  setMetadata(lines.slice(0, maxItems));
                }}
                useBrandVoice={useBrandVoice}
                compact
              />
            }>Ranked Items</FieldLabel>
            <div className="space-y-2">
              {listItems.map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <RankBadge index={i} />
                  <div className="flex-1 min-w-0">
                    <TextInput value={item} onChange={(v) => meta.update(i, v)} placeholder="Title — Subtitle" />
                    <ItemImageInput url={itemImages[i] || ""} onChange={(v) => updateItemImage(i, v)} onPickFromLibrary={() => openPickerForIndex(i)} />
                  </div>
                  <RemoveButton onClick={() => meta.remove(i)} />
                </div>
              ))}
              {listItems.length < maxItems && <AddButton onClick={meta.add} label="+ Add item" />}
            </div>
          </div>
          <div>
            <FieldLabel action={
              <AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />
            }>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Call to action" />
          </div>
          <AssetPickerModal isOpen={pickerOpen} onClose={() => { setPickerOpen(false); setPickerTargetIndex(null); }} onSelect={(url) => handlePickAsset(url)} organizationId={organizationId} filterType="image" title="Pick Item Image" />
        </div>
      );
    }

    case "event_card":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Event Title" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Event Title</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Event name" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Description" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Description</FieldLabel>
            <TextArea value={subline} onChange={setSubline} placeholder="Event description..." rows={3} />
          </div>
          <div>
            <FieldLabel>Event Details (Date, Location, Category)</FieldLabel>
            <div className="space-y-2">
              {meta.items.slice(0, 3).map((m, i) => (
                <TextInput key={i} value={m} onChange={(v) => meta.update(i, v)} placeholder={["Date/time", "Location", "Category"][i]} />
              ))}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="RSVP, Register, Save your spot..." />
          </div>
        </div>
      );

    case "report_summary":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Report Title" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Report Title</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Report title or finding" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Summary" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Summary</FieldLabel>
            <TextArea value={subline} onChange={setSubline} placeholder="One paragraph summary of the report..." rows={4} />
          </div>
          <div>
            <FieldLabel>Key Findings (up to 3)</FieldLabel>
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <TextInput key={i} value={meta.items[i] || ""} onChange={(v) => meta.update(i, v)} placeholder={`Finding ${i + 1}...`} />
              ))}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Download, Read more..." />
          </div>
        </div>
      );

    case "brief_highlight":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Brief Title" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Brief Title</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Brief or project title" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Overview" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Overview</FieldLabel>
            <TextArea value={subline} onChange={setSubline} placeholder="Brief overview..." rows={3} />
          </div>
          <div>
            <FieldLabel>Key Points (up to 4)</FieldLabel>
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <TextInput key={i} value={meta.items[i] || ""} onChange={(v) => meta.update(i, v)} placeholder={`Point ${i + 1}...`} />
              ))}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Open brief, Review..." />
          </div>
        </div>
      );

    case "product_showcase":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Product Name" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Product Name</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Product or feature name" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Description" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Description</FieldLabel>
            <TextArea value={subline} onChange={setSubline} placeholder="One-line value proposition..." rows={3} />
          </div>
          <div>
            <FieldLabel>Features (up to 3)</FieldLabel>
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <TextInput key={i} value={meta.items[i] || ""} onChange={(v) => meta.update(i, v)} placeholder={`Feature ${i + 1}...`} />
              ))}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Get started, Try it free..." />
          </div>
        </div>
      );

    case "quote_card":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Quote" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Quote</FieldLabel>
            <TextArea value={headline} onChange={setHeadline} placeholder="The quote or testimonial text..." rows={5} />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Attribution" prompt={`Write a short attribution (name, title, company) for a quote from a ${contentType}. Return ONLY the attribution text.`} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Attribution</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Name, Title, or Source" />
          </div>
          <div>
            <FieldLabel>Context Tags</FieldLabel>
            <div className="space-y-2">
              {meta.items.slice(0, 3).map((m, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input type="text" value={m} onChange={(e) => meta.update(i, e.target.value)} placeholder="Tag..." className="flex-1 px-3 py-1.5 rounded-md border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green" />
                  <button onClick={() => meta.remove(i)} className="text-metadata-grey hover:text-red-500 text-xs px-1 cursor-pointer">&times;</button>
                </div>
              ))}
              {meta.items.length < 3 && <AddButton onClick={meta.add} label="+ Add tag" />}
            </div>
          </div>
        </div>
      );

    case "editorial_essay":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Headline" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Headline</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Essay headline" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Body Copy" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} maxTokens={800} useBrandVoice={useBrandVoice} compact />}>Body Copy</FieldLabel>
            <TextArea value={subline} onChange={setSubline} placeholder="Write the body copy here..." rows={8} />
            <p className="text-[10px] text-metadata-grey mt-1 font-inter">
              {subline.trim().split(/\s+/).filter(Boolean).length} words
            </p>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Read more, Subscribe..." />
          </div>
        </div>
      );

    case "new_arrivals_grid": {
      const items = meta.items.slice(0, 4);
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Headline" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Headline</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="New arrivals or highlights" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Subline" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Subline</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Short description" />
          </div>
          <div>
            <FieldLabel>Items (max 4)</FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              {items.map((item, i) => (
                <div key={i} className="space-y-1">
                  <TextInput value={item} onChange={(v) => meta.update(i, v)} placeholder={`Item ${i + 1}`} />
                  <ItemImageInput url={itemImages[i] || ""} onChange={(v) => updateItemImage(i, v)} onPickFromLibrary={() => openPickerForIndex(i)} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Explore all..." />
          </div>
          <AssetPickerModal isOpen={pickerOpen} onClose={() => { setPickerOpen(false); setPickerTargetIndex(null); }} onSelect={(url) => handlePickAsset(url)} organizationId={organizationId} filterType="image" title="Pick Item Image" />
        </div>
      );
    }

    case "object_grid": {
      const items = meta.items.slice(0, 6);
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Headline" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Headline</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Collection or grid title" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Subline" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Subline</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Short description" />
          </div>
          <div>
            <FieldLabel>Objects (max 6)</FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              {items.map((item, i) => (
                <div key={i} className="space-y-1">
                  <TextInput value={item} onChange={(v) => meta.update(i, v)} placeholder={`Object ${i + 1}`} />
                  <ItemImageInput url={itemImages[i] || ""} onChange={(v) => updateItemImage(i, v)} onPickFromLibrary={() => openPickerForIndex(i)} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="View collection..." />
          </div>
          <AssetPickerModal isOpen={pickerOpen} onClose={() => { setPickerOpen(false); setPickerTargetIndex(null); }} onSelect={(url) => handlePickAsset(url)} organizationId={organizationId} filterType="image" title="Pick Item Image" />
        </div>
      );
    }

    case "text_overlay":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Quote" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Quote</FieldLabel>
            <TextArea value={headline} onChange={setHeadline} placeholder="The quote or testimonial..." rows={5} />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Attribution" prompt={`Write a short attribution for a quote from a ${contentType}. Return ONLY the attribution text.`} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Attribution</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Name, Title, or Source" />
          </div>
        </div>
      );

    case "floating_product":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Product Name" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Product Name</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Product name or tagline" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Tagline" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Tagline</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Single benefit statement or tagline" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Shop now, Discover, Pre-order..." />
          </div>
        </div>
      );

    case "lookbook_spread": {
      const lookItems = meta.items.slice(0, 2);
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Collection Title" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Collection Title</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Collection or season name" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Subtitle" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Subtitle</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Editorial subline about the collection" />
          </div>
          <div>
            <FieldLabel>Side Images (up to 2)</FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              {lookItems.map((item, i) => (
                <div key={i} className="space-y-1">
                  <TextInput value={item} onChange={(v) => meta.update(i, v)} placeholder={`Image ${i + 1} label (optional)`} />
                  <ItemImageInput url={itemImages[i] || ""} onChange={(v) => updateItemImage(i, v)} onPickFromLibrary={() => openPickerForIndex(i)} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <FieldLabel>Season / Tags</FieldLabel>
            <div className="space-y-2">
              {meta.items.slice(2, 5).map((m, i) => {
                const idx = i + 2;
                return (
                  <div key={idx} className="flex items-center gap-2">
                    <input type="text" value={m} onChange={(e) => meta.update(idx, e.target.value)} className="flex-1 px-3 py-1.5 rounded-md border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green" placeholder="Tag..." />
                    <button onClick={() => meta.remove(idx)} className="text-metadata-grey hover:text-red-500 text-xs px-1 cursor-pointer">&times;</button>
                  </div>
                );
              })}
              {meta.items.length < 5 && <AddButton onClick={meta.add} label="+ Add tag" />}
            </div>
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Explore collection, Shop now..." />
          </div>
          <AssetPickerModal isOpen={pickerOpen} onClose={() => { setPickerOpen(false); setPickerTargetIndex(null); }} onSelect={(url) => handlePickAsset(url)} organizationId={organizationId} filterType="image" title="Pick Side Image" />
        </div>
      );
    }

    case "campaign_hero":
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Campaign Headline" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Campaign Headline</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="One powerful word or phrase" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Subline" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Subline</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Mood-driven supporting line" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Explore campaign, Watch film, Discover..." />
          </div>
        </div>
      );

    case "hero_text_bottom":
    case "editorial_split":
    case "announcement_banner":
    case "playlist_cover":
    case "centered_minimal":
    case "product_detail_callouts":
    case "before_after_split":
    case "split_screen_editorial":
    case "layer_cake":
    case "full_width_image_banner":
    default: {
      const isSplit = composition === "editorial_split";
      return (
        <div className="space-y-4">
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Headline" prompt={headlinePrompt} onAccept={setHeadline} currentValue={headline} useBrandVoice={useBrandVoice} compact />}>Headline</FieldLabel>
            <TextInput value={headline} onChange={setHeadline} placeholder="Main headline" size="md" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="Subline" prompt={sublinePrompt} onAccept={setSubline} currentValue={subline} useBrandVoice={useBrandVoice} compact />}>Subline</FieldLabel>
            <TextInput value={subline} onChange={setSubline} placeholder="Supporting description" />
          </div>
          <div>
            <FieldLabel action={<AIGenerateButton fieldLabel="CTA" prompt={ctaPrompt} onAccept={setCta} currentValue={cta} useBrandVoice={useBrandVoice} compact />}>CTA</FieldLabel>
            <TextInput value={cta} onChange={setCta} placeholder="Call to action" />
          </div>
          {isSplit && (
            <div>
              <FieldLabel>Metadata Tags</FieldLabel>
              <div className="space-y-2">
                {meta.items.map((m, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input type="text" value={m} onChange={(e) => meta.update(i, e.target.value)} className="flex-1 px-3 py-1.5 rounded-md border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green" />
                    <button onClick={() => meta.remove(i)} className="text-metadata-grey hover:text-red-500 text-xs px-1 cursor-pointer">&times;</button>
                  </div>
                ))}
                <AddButton onClick={meta.add} label="+ Add tag" />
              </div>
            </div>
          )}
        </div>
      );
    }
  }
}