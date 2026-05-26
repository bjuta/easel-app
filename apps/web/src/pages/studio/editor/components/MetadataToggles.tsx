import { useState } from "react";
import { MapPin, Calendar, Tag as TagIcon, Music, Building2, Users, Globe, BookOpen, FolderOpen, Type } from "lucide-react";

interface MetadataField {
  key: string;
  label: string;
  placeholder: string;
  icon: React.ElementType;
}

const ENTITY_FIELDS: Record<string, MetadataField[]> = {
  artist: [
    { key: "origin_country", label: "Origin Country", placeholder: "e.g. United States", icon: Globe },
    { key: "primary_genre", label: "Category / Style", placeholder: "e.g. Editorial", icon: Music },
    { key: "label", label: "Publisher / Brand", placeholder: "e.g. Independent", icon: Building2 },
    { key: "active_since", label: "Active Since", placeholder: "e.g. 2018", icon: Calendar },
    { key: "bio_excerpt", label: "Description / Overview", placeholder: "Short description...", icon: Type },
  ],
  chart: [
    { key: "year", label: "Year", placeholder: "e.g. 2024", icon: Calendar },
    { key: "region", label: "Region", placeholder: "e.g. North America", icon: Globe },
    { key: "chart_type", label: "Ranking Type", placeholder: "Items or Categories", icon: FolderOpen },
    { key: "position", label: "Position", placeholder: "e.g. Top 10", icon: TagIcon },
  ],
  guide: [
    { key: "category", label: "Category", placeholder: "e.g. City Guide", icon: FolderOpen },
    { key: "author", label: "Author", placeholder: "e.g. Editorial Team", icon: Type },
    { key: "year", label: "Year", placeholder: "e.g. 2024", icon: Calendar },
    { key: "topic_tags", label: "Topic Tags", placeholder: "Comma-separated tags...", icon: TagIcon },
  ],
  label: [
    { key: "city", label: "City", placeholder: "e.g. New York", icon: MapPin },
    { key: "founded", label: "Founded", placeholder: "e.g. 2015", icon: Calendar },
    { key: "type", label: "Type", placeholder: "Independent / Corporate", icon: Building2 },
    { key: "artists_count", label: "Team Size", placeholder: "e.g. 12", icon: Users },
  ],
  genre: [
    { key: "origin_country", label: "Origin Country", placeholder: "e.g. United States", icon: Globe },
    { key: "era", label: "Era", placeholder: "e.g. 2010s", icon: Calendar },
    { key: "parent_genre", label: "Parent Category", placeholder: "e.g. Lifestyle", icon: Music },
    { key: "mood", label: "Mood Tags", placeholder: "e.g. energetic, calm", icon: TagIcon },
  ],
  release: [
    { key: "release_type", label: "Content Type", placeholder: "Series / Edition / Standalone", icon: FolderOpen },
    { key: "year", label: "Year", placeholder: "e.g. 2023", icon: Calendar },
    { key: "artist", label: "Creator / Author", placeholder: "e.g. Team Name", icon: Users },
    { key: "label", label: "Company", placeholder: "e.g. Independent", icon: Building2 },
  ],
};

interface MetadataTogglesProps {
  entityType: string;
  values: Record<string, string>;
  onChange: (values: Record<string, string>) => void;
  onToggleMeta: (key: string, value: string) => void;
}

export default function MetadataToggles({ entityType, values, onChange, onToggleMeta }: MetadataTogglesProps) {
  const fields = ENTITY_FIELDS[entityType] || ENTITY_FIELDS.artist;
  const [openFields, setOpenFields] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    fields.forEach((f) => {
      init[f.key] = !!values[f.key];
    });
    return init;
  });

  function toggleField(key: string) {
    const next = { ...openFields, [key]: !openFields[key] };
    setOpenFields(next);
    if (!next[key]) {
      // Remove from values when closed
      const nextVals = { ...values };
      delete nextVals[key];
      onChange(nextVals);
    }
  }

  function updateValue(key: string, val: string) {
    const next = { ...values, [key]: val };
    onChange(next);
    onToggleMeta(key, val);
  }

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-inter font-semibold text-metadata-grey uppercase tracking-wider mb-2">
        Entity Metadata
      </h3>
      <p className="text-[10px] text-metadata-grey font-inter mb-3">
        Toggle fields to include them in the asset metadata.
      </p>

      {fields.map((field) => {
        const Icon = field.icon;
        const isOpen = openFields[field.key];
        const hasValue = !!values[field.key];

        return (
          <div key={field.key} className="border border-soft-grey rounded-lg overflow-hidden">
            <button
              onClick={() => toggleField(field.key)}
              className={`w-full flex items-center gap-2 px-3 py-2.5 text-left transition-colors ${
                isOpen ? "bg-paper" : "bg-white hover:bg-paper"
              }`}
            >
              <div
                className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                  isOpen ? "bg-easel-green/15" : "bg-soft-grey/40"
                }`}
              >
                <Icon className={`w-3 h-3 ${isOpen ? "text-easel-green" : "text-metadata-grey"}`} />
              </div>
              <span className={`text-xs font-inter font-medium flex-1 ${isOpen ? "text-ink-black" : "text-metadata-grey"}`}>
                {field.label}
              </span>
              <div
                className={`w-8 h-4 rounded-full transition-colors relative ${
                  isOpen ? "bg-easel-green" : "bg-soft-grey"
                }`}
              >
                <div
                  className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
                    isOpen ? "translate-x-4" : "translate-x-0.5"
                  }`}
                />
              </div>
            </button>

            {isOpen && (
              <div className="px-3 pb-3 pt-1 bg-white border-t border-soft-grey/50">
                <input
                  type="text"
                  value={values[field.key] || ""}
                  onChange={(e) => updateValue(field.key, e.target.value)}
                  placeholder={field.placeholder}
                  className="w-full px-2.5 py-1.5 rounded-md border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green bg-paper"
                />
                {hasValue && (
                  <div className="flex items-center gap-1 mt-1.5">
                    <span className="text-[10px] text-easel-green font-inter">Active in metadata</span>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}