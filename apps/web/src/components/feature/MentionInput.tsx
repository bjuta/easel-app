import { useState, useRef, useEffect, useCallback } from "react";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
import { supabase } from "@/lib/supabase";

interface OrgMember {
  user_id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
}

interface MentionInputProps {
  value: string;
  onChange: (val: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

export default function MentionInput({
  value,
  onChange,
  onKeyDown,
  placeholder,
  className,
  autoFocus,
  disabled,
}: MentionInputProps) {
  const { organizationId } = useBrandConfig();
  const inputRef = useRef<HTMLInputElement>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [query, setQuery] = useState("");
  const [allMembers, setAllMembers] = useState<OrgMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [dropdownPos, setDropdownPos] = useState({
    top: 0,
    left: 0,
    width: 0,
    placeAbove: true,
  });

  /* ── fetch org members once per org ── */
  const fetchMembers = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("studio_organization_members")
      .select("user_id, email, profiles(full_name, avatar_url)")
      .eq("organization_id", organizationId);

    if (!error && data) {
      setAllMembers(
        (data as unknown as Array<{
          user_id: string;
          email: string;
          profiles: { full_name: string | null; avatar_url: string | null } | null;
        }>).map((m) => ({
          user_id: m.user_id,
          email: m.email,
          full_name: m.profiles?.full_name || null,
          avatar_url: m.profiles?.avatar_url || null,
        }))
      );
    }
    setLoading(false);
  }, [organizationId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  /* ── detect @ near cursor ── */
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const cursorPos = input.selectionStart ?? value.length;
    const textBeforeCursor = value.slice(0, cursorPos);
    const lastAt = textBeforeCursor.lastIndexOf("@");

    if (lastAt !== -1) {
      const afterAt = textBeforeCursor.slice(lastAt + 1);
      const hasSpace = afterAt.includes(" ");
      if (!hasSpace && afterAt.length <= 30) {
        setQuery(afterAt.toLowerCase());
        setHighlightedIndex(0);
        setShowDropdown(true);

        const rect = input.getBoundingClientRect();
        const dropdownHeight = Math.min(filteredMembers.length * 44 + 8, 200);
        const placeAbove = rect.top > dropdownHeight + 8;
        setDropdownPos({
          top: placeAbove ? rect.top - dropdownHeight - 4 : rect.bottom + 4,
          left: rect.left,
          width: rect.width,
          placeAbove,
        });
        return;
      }
    }
    setShowDropdown(false);
  }, [value]);

  const filteredMembers = allMembers.filter((m) => {
    const q = query;
    if (!q) return true;
    const name = (m.full_name || "").toLowerCase();
    const email = m.email.toLowerCase();
    return name.includes(q) || email.includes(q);
  });

  /* ── insert mention ── */
  const insertMention = useCallback(
    (member: OrgMember) => {
      const input = inputRef.current;
      if (!input) return;

      const cursorPos = input.selectionStart ?? value.length;
      const textBeforeCursor = value.slice(0, cursorPos);
      const lastAt = textBeforeCursor.lastIndexOf("@");
      if (lastAt === -1) return;

      const before = value.slice(0, lastAt);
      const after = value.slice(cursorPos);
      const mention = `@${member.email}`;
      const newVal = before + mention + " " + after;
      onChange(newVal);
      setShowDropdown(false);

      requestAnimationFrame(() => {
        const newPos = lastAt + mention.length + 1;
        input.setSelectionRange(newPos, newPos);
        input.focus();
      });
    },
    [value, onChange]
  );

  /* ── keyboard navigation ── */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (!showDropdown || filteredMembers.length === 0) {
        onKeyDown?.(e);
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setHighlightedIndex((i) =>
          Math.min(i + 1, filteredMembers.length - 1)
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setHighlightedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        const member = filteredMembers[highlightedIndex];
        if (member) insertMention(member);
      } else if (e.key === "Escape") {
        e.preventDefault();
        setShowDropdown(false);
      } else {
        onKeyDown?.(e);
      }
    },
    [showDropdown, filteredMembers, highlightedIndex, insertMention, onKeyDown]
  );

  /* ── close on click outside / scroll ── */
  useEffect(() => {
    if (!showDropdown) return;
    const onPointer = (e: MouseEvent) => {
      if (!inputRef.current?.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    const onScroll = () => setShowDropdown(false);
    document.addEventListener("mousedown", onPointer);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [showDropdown]);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={className}
        autoFocus={autoFocus}
        disabled={disabled}
      />

      {showDropdown && (
        <div
          className="fixed z-[100] bg-white rounded-lg border border-wk-softGrey shadow-xl overflow-hidden flex flex-col"
          style={{
            top: dropdownPos.top,
            left: dropdownPos.left,
            width: dropdownPos.width,
            maxHeight: 200,
          }}
        >
          {loading && (
            <div className="px-3 py-2 text-[11px] font-inter text-wk-metaGrey">
              Loading members...
            </div>
          )}

          {!loading && filteredMembers.length === 0 && (
            <div className="px-3 py-2 text-[11px] font-inter text-wk-metaGrey">
              No members found
            </div>
          )}

          {!loading &&
            filteredMembers.length > 0 &&
            filteredMembers.map((m, i) => (
              <button
                key={m.user_id}
                type="button"
                onMouseEnter={() => setHighlightedIndex(i)}
                onClick={() => insertMention(m)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors ${
                  i === highlightedIndex
                    ? "bg-wk-green/10"
                    : "hover:bg-wk-paper/80"
                }`}
              >
                {m.avatar_url ? (
                  <img
                    src={m.avatar_url}
                    alt=""
                    className="w-6 h-6 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div className="w-6 h-6 rounded-full bg-wk-green/20 flex items-center justify-center text-[10px] font-inter font-bold text-wk-green shrink-0">
                    {(m.full_name || m.email).charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-inter font-medium text-wk-ink truncate">
                    {m.full_name || m.email}
                  </p>
                  <p className="text-[10px] font-inter text-wk-metaGrey truncate">
                    {m.email}
                  </p>
                </div>
              </button>
            ))}
        </div>
      )}
    </div>
  );
}