import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  ArrowLeft,
  SlidersHorizontal,
  Inbox,
  AlertTriangle,
} from "lucide-react";
import NotificationFeed from "./components/NotificationFeed";
import NotificationSettingsPanel from "./components/NotificationSettingsPanel";

type TabKey = "inbox" | "settings";

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("inbox");
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [pendingTab, setPendingTab] = useState<TabKey | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);

  /* ── beforeunload guard ── */
  useEffect(() => {
    if (!settingsDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [settingsDirty]);

  /* ── dirty tab guards ── */
  const handleTabClick = (tab: TabKey) => {
    if (tab === activeTab) return;
    if (settingsDirty) {
      setPendingTab(tab);
      setShowConfirm(true);
      return;
    }
    setActiveTab(tab);
  };

  const handleBackToStudio = () => {
    if (settingsDirty) {
      setPendingTab(null);
      setShowConfirm(true);
      return;
    }
    navigate("/studio");
  };

  const confirmSwitch = () => {
    if (pendingTab) setActiveTab(pendingTab);
    setSettingsDirty(false);
    setPendingTab(null);
    setShowConfirm(false);
  };

  const cancelSwitch = () => {
    setPendingTab(null);
    setShowConfirm(false);
  };

  const handleConfirmLeave = () => {
    setSettingsDirty(false);
    setShowConfirm(false);
    if (pendingTab) {
      setActiveTab(pendingTab);
      setPendingTab(null);
    } else {
      navigate("/studio");
    }
  };

  return (
    <div className="min-h-screen bg-paper font-inter">

      <main className="max-w-3xl mx-auto px-4 md:px-6 py-8">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={handleBackToStudio}
            className="inline-flex items-center gap-1.5 text-xs text-metadata-grey hover:text-ink-black transition-colors mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Studio
          </button>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-ink-black flex items-center justify-center">
              <Bell className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-garamond text-2xl md:text-3xl font-semibold text-ink-black">
                Notifications
              </h1>
              <p className="text-sm text-metadata-grey mt-0.5">
                See what&apos;s happening and choose how you get reached.
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 bg-white border border-soft-grey rounded-lg p-1 mb-6 w-fit">
          <button
            onClick={() => handleTabClick("inbox")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium font-inter transition-colors whitespace-nowrap ${
              activeTab === "inbox"
                ? "bg-ink-black text-white"
                : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            Inbox
          </button>
          <button
            onClick={() => handleTabClick("settings")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium font-inter transition-colors whitespace-nowrap ${
              activeTab === "settings"
                ? "bg-ink-black text-white"
                : "text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Settings
            {settingsDirty && (
              <span className="w-1.5 h-1.5 rounded-full bg-easel-green shrink-0" />
            )}
          </button>
        </div>

        {activeTab === "inbox" && <NotificationFeed />}
        {activeTab === "settings" && (
          <NotificationSettingsPanel onDirtyChange={setSettingsDirty} />
        )}
      </main>

      {/* Unsaved changes confirmation dialog */}
      {showConfirm && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 px-4">
          <div className="bg-white rounded-xl border border-soft-grey shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
              </div>
              <h3 className="font-garamond text-base font-semibold text-ink-black">
                Unsaved Changes
              </h3>
            </div>
            <p className="text-sm text-metadata-grey leading-relaxed mb-5">
              You have unsaved notification settings. If you leave now, your
              changes will be lost.
            </p>
            <div className="flex flex-col-reverse sm:flex-row gap-2">
              <button
                onClick={cancelSwitch}
                className="flex-1 px-4 py-2 rounded-md text-sm font-medium text-ink-black bg-paper hover:bg-soft-grey/50 transition-colors border border-soft-grey"
              >
                Keep Editing
              </button>
              <button
                onClick={handleConfirmLeave}
                className="flex-1 px-4 py-2 rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700 transition-colors"
              >
                Discard & Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}