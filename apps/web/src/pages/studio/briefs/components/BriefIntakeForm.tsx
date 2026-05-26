import { useState } from "react";
import {
  X,
  Send,
  AlertCircle,
  CheckCircle2,
  FileText,
  User,
  Mail,
  Building2,
  Calendar,
  Tag,
  Info,
} from "lucide-react";

interface BriefIntakeFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (brief: {
    requester_name: string;
    requester_email: string;
    requester_team?: string;
    title: string;
    description: string;
    format_requested: string;
    priority: string;
    due_date?: string;
  }) => Promise<void>;
  submitting: boolean;
}

const FORMAT_OPTIONS = [
  { value: "feed", label: "Feed Post" },
  { value: "story", label: "Story" },
  { value: "portrait", label: "Portrait" },
  { value: "banner", label: "Banner" },
  { value: "carousel", label: "Carousel" },
  { value: "video", label: "Video" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

export default function BriefIntakeForm({
  isOpen,
  onClose,
  onSubmit,
  submitting,
}: BriefIntakeFormProps) {
  const [form, setForm] = useState({
    requester_name: "",
    requester_email: "",
    requester_team: "",
    title: "",
    description: "",
    format_requested: "feed",
    priority: "medium",
    due_date: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>();

  if (!isOpen) return null;

  function validate(): boolean {
    const e: Record<string, string> = {};
    if (!form.requester_name.trim()) e.requester_name = "Name is required";
    if (!form.requester_email.trim()) e.requester_email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.requester_email))
      e.requester_email = "Invalid email";
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.description.trim()) e.description = "Description is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleSubmit() {
    if (!validate()) return;
    onSubmit({
      requester_name: form.requester_name,
      requester_email: form.requester_email,
      requester_team: form.requester_team || undefined,
      title: form.title,
      description: form.description,
      format_requested: form.format_requested,
      priority: form.priority,
      due_date: form.due_date || undefined,
    }).then(() => {
      setForm({
        requester_name: "",
        requester_email: "",
        requester_team: "",
        title: "",
        description: "",
        format_requested: "feed",
        priority: "medium",
        due_date: "",
      });
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-soft-grey px-5 py-4 flex items-center justify-between rounded-t-xl">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-50 flex items-center justify-center">
              <FileText className="w-4 h-4 text-violet-600" />
            </div>
            <div>
              <h2 className="text-sm font-inter font-semibold text-ink-black">
                New Creative Brief
              </h2>
              <p className="text-[11px] text-metadata-grey font-inter">
                Submit a request for creative work
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:bg-soft-grey/50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-5 space-y-4">
          {/* Requester info */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                <User className="w-3 h-3 inline mr-1" />
                Your Name
              </label>
              <input
                type="text"
                value={form.requester_name}
                onChange={(e) => setForm((f) => ({ ...f, requester_name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                placeholder="Jane Doe"
              />
              {errors.requester_name && (
                <p className="text-[10px] text-red-500 font-inter mt-0.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.requester_name}
                </p>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                <Mail className="w-3 h-3 inline mr-1" />
                Email
              </label>
              <input
                type="email"
                value={form.requester_email}
                onChange={(e) => setForm((f) => ({ ...f, requester_email: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
                placeholder="jane@company.com"
              />
              {errors.requester_email && (
                <p className="text-[10px] text-red-500 font-inter mt-0.5 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.requester_email}
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
              <Building2 className="w-3 h-3 inline mr-1" />
              Team / Department (optional)
            </label>
            <input
              type="text"
              value={form.requester_team}
              onChange={(e) => setForm((f) => ({ ...f, requester_team: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
              placeholder="Marketing, Product, etc."
            />
          </div>

          <div className="border-t border-soft-grey pt-4">
            <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
              <Tag className="w-3 h-3 inline mr-1" />
              Project Title
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
              placeholder="Summer Campaign Hero Image"
            />
            {errors.title && (
              <p className="text-[10px] text-red-500 font-inter mt-0.5 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {errors.title}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
              <Info className="w-3 h-3 inline mr-1" />
              Description & Requirements
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={4}
              maxLength={500}
              className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none"
              placeholder="Describe what you need, brand guidelines, target audience, key messaging..."
            />
            <div className="flex justify-between mt-0.5">
              {errors.description ? (
                <p className="text-[10px] text-red-500 font-inter flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" /> {errors.description}
                </p>
              ) : (
                <span />
              )}
              <span className="text-[10px] text-metadata-grey font-inter">
                {form.description.length}/500
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                Format
              </label>
              <select
                value={form.format_requested}
                onChange={(e) => setForm((f) => ({ ...f, format_requested: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white"
              >
                {FORMAT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green bg-white"
              >
                {PRIORITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-inter font-medium text-metadata-grey mb-1">
                <Calendar className="w-3 h-3 inline mr-1" />
                Due Date
              </label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm((f) => ({ ...f, due_date: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-soft-grey text-xs font-inter text-ink-black focus:outline-none focus:border-easel-green"
              />
            </div>
          </div>
        </div>

        <div className="sticky bottom-0 bg-white border-t border-soft-grey px-5 py-4 flex items-center justify-between rounded-b-xl">
          <p className="text-[11px] text-metadata-grey font-inter">
            Your brief will be reviewed by the creative team.
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-soft-grey text-xs font-inter font-medium text-metadata-grey hover:bg-soft-grey/30 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-ink-black text-white text-xs font-inter font-medium hover:bg-black/80 transition-colors disabled:opacity-50 flex items-center gap-1.5"
            >
              {submitting ? (
                <>
                  <CheckCircle2 className="w-3 h-3 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-3 h-3" />
                  Submit Brief
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}