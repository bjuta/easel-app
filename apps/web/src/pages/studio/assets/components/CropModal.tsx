import { useState } from "react";
import { supabase } from "@/lib/supabase";
import ImageCropStudio from "@/pages/studio/editor/components/ImageCropStudio";

interface CropModalProps {
  assetId: number | null;
  imageUrl: string;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function CropModal({
  assetId,
  imageUrl,
  isOpen,
  onClose,
  onSaved,
}: CropModalProps) {
  const [saving, setSaving] = useState(false);

  if (!isOpen || !assetId) return null;

  async function handleApply(newUrl: string, _zoom: number, _focalX: number, _focalY: number) {
    // Only update DB if URL actually changed (user uploaded new image in crop studio)
    if (newUrl !== imageUrl) {
      setSaving(true);
      const { error } = await supabase
        .from("studio_media_assets")
        .update({ original_url: newUrl, updated_at: new Date().toISOString() })
        .eq("id", assetId);

      setSaving(false);
      if (!error) {
        onSaved();
      }
    }
    onClose();
  }

  return (
    <div className="relative">
      <ImageCropStudio
        imageUrl={imageUrl}
        onClose={onClose}
        onApply={handleApply}
        currentZoom={100}
        currentFocalX={50}
        currentFocalY={50}
      />
      {saving && (
        <div className="fixed inset-0 z-[60] bg-black/20 flex items-center justify-center">
          <div className="bg-white rounded-lg px-4 py-3 shadow-lg flex items-center gap-2 text-sm font-inter text-ink-black">
            <div className="w-4 h-4 border-2 border-soft-grey border-t-easel-green rounded-full animate-spin" />
            Saving crop...
          </div>
        </div>
      )}
    </div>
  );
}