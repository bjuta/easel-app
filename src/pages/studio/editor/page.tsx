import { useState, useCallback, useEffect, useRef, lazy, Suspense } from "react";
import { Link, useSearchParams, useLocation } from "react-router-dom";
import { useBrandConfig } from "@/contexts/BrandConfigContext";
const LeftPanel = lazy(() => import("./components/LeftPanel"));
import Canvas from "./components/Canvas";
const RightPanel = lazy(() => import("./components/RightPanel"));
import BottomBar from "./components/BottomBar";
import ImageCropStudio from "./components/ImageCropStudio";
import { supabase } from "@/lib/supabase";
import AssetPackSelector from "./components/AssetPackSelector";
import ExportModal from "./components/ExportModal";
import VersionHistory from "./components/VersionHistory";
import CompareMode from "./components/CompareMode";
import { useSubscription } from "@/hooks/useSubscription";
import { getPresetDefaults } from "@/hooks/useWorkspacePreset";
import UpgradeBanner from "@/components/feature/UpgradeBanner";
import { Loader2, AlertTriangle, Building2, X, Send, PackageOpen } from "lucide-react";
import { usePresence } from "@/hooks/usePresence";
import PresenceOverlay from "./components/PresenceOverlay";
import CanvasComments from "./components/CanvasComments";
import { DEFAULT_ANIMATION_STATE, type CompositionAnimationState } from "@/lib/animation";
import { usePlugins, type PluginInstance } from "@/hooks/usePlugins";
import { audit } from "@/lib/auditLog";
import { analytics } from "@/lib/analytics";
import { workflowTriggers } from "@/lib/workflowEngine";
import { useMobileDetect } from "@/hooks/useMobileDetect";
import MobileEditorLayout from "./components/MobileEditorLayout";
import { useTouchGestures } from "@/hooks/useTouchGestures";
import { useOffline } from "@/hooks/useOffline";
import { saveDraft, pushSyncQueue } from "@/lib/idbDraftCache";
import { WifiOff, Cloud, Loader2 as SyncIcon } from "lucide-react";
import AssetActivityLog from "./components/AssetActivityLog";
import { Mail } from "lucide-react";
import SpecimenGalleryModal from "./components/SpecimenGalleryModal";
import ArtDirectionPreviewPanel from "./components/ArtDirectionPreviewPanel";
import { AssetService } from "@/lib/easel-api";

export interface EditorState {
  // Content
  entityType: string;
  setEntityType: (v: string) => void;
  primaryIntent: string;
  setPrimaryIntent: (v: string) => void;
  outputFormat: string;
  setOutputFormat: (v: string) => void;

  // Entity metadata
  entityMeta: Record<string, string>;
  setEntityMeta: (v: Record<string, string>) => void;

  // Design
  templateFamily: string;
  setTemplateFamily: (v: string) => void;
  compositionType: string;
  setCompositionType: (v: string) => void;
  colorMode: string;
  setColorMode: (v: string) => void;
  typographyMode: string;
  setTypographyMode: (v: string) => void;
  format: string;
  setFormat: (v: string) => void;

  // Specimen-driven design
  specimenMode: boolean;
  setSpecimenMode: (v: boolean) => void;
  designSchool: string;
  setDesignSchool: (v: string) => void;
  specimenSeed: number;
  setSpecimenSeed: (v: number) => void;
  selectedSpecimenId: string | null;
  setSelectedSpecimenId: (v: string | null) => void;
  selectedSpecimenAtoms: Record<string, string> | null;
  setSelectedSpecimenAtoms: (v: Record<string, string> | null) => void;

  // Copy
  headline: string;
  setHeadline: (v: string) => void;
  subline: string;
  setSubline: (v: string) => void;
  cta: string;
  setCta: (v: string) => void;
  metadata: string[];
  setMetadata: (v: string[]) => void;
  itemImages: string[];
  setItemImages: (v: string[]) => void;
  showAlternatives: boolean;
  setShowAlternatives: (v: boolean) => void;
  useBrandVoice: boolean;
  setUseBrandVoice: (v: boolean) => void;

  // Image
  imageUrl: string;
  setImageUrl: (v: string) => void;
  imageRole: string;
  setImageRole: (v: string) => void;
  cropZoom: number;
  setCropZoom: (v: number) => void;
  focalX: number;
  setFocalX: (v: number) => void;
  focalY: number;
  setFocalY: (v: number) => void;

  // Modals
  cropStudioOpen: boolean;
  setCropStudioOpen: (v: boolean) => void;
  assetPackOpen: boolean;
  setAssetPackOpen: (v: boolean) => void;
  exportModalOpen: boolean;
  setExportModalOpen: (v: boolean) => void;
  versionHistoryOpen: boolean;
  setVersionHistoryOpen: (v: boolean) => void;
  compareModeOpen: boolean;
  setCompareModeOpen: (v: boolean) => void;
  specimenGalleryOpen: boolean;
  setSpecimenGalleryOpen: (v: boolean) => void;
  compareVersion: { id: number; version_number: number; snapshot: Record<string, unknown>; change_summary: string; created_at: string } | null;
  setCompareVersion: (v: { id: number; version_number: number; snapshot: Record<string, unknown>; change_summary: string; created_at: string } | null) => void;

  // Layout
  density: string;
  setDensity: (v: string) => void;
  logoPosition: string;
  setLogoPosition: (v: string) => void;
  titleScale: string;
  setTitleScale: (v: string) => void;
  imageScale: string;
  setImageScale: (v: string) => void;
  spacing: string;
  setSpacing: (v: string) => void;
  greenUsage: string;
  setGreenUsage: (v: string) => void;

  // Animation
  animation: CompositionAnimationState;
  setAnimation: (v: CompositionAnimationState) => void;

  // Plugins
  pluginInstances: PluginInstance[];

  // State
  locks: Record<string, boolean>;
  toggleLock: (field: string) => void;
  approvalStatus: string;
  setApprovalStatus: (v: string) => void;

  // Actions
  undo: () => void;
  redo: () => void;
  duplicate: () => void;
  compare: () => void;
  regenerate: () => void;
  setMyField: (field: string | null) => void;
  updateWorkingOn?: (assetId: string | null, assetTitle: string | null, field: string | null) => void;

  // Activity log
  activityLogOpen: boolean;
  setActivityLogOpen: (v: boolean) => void;
}

function EditorPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const assetId = searchParams.get("asset");
  const highlightCommentId = searchParams.get("comment")
    ? parseInt(searchParams.get("comment")!, 10)
    : null;
  const [isLoadingAsset, setIsLoadingAsset] = useState(!!assetId);
  const { organizationId } = useBrandConfig();
  const [saveError, setSaveError] = useState<string | null>(null);
  const { isMobile } = useMobileDetect();

  // Offline support
  const { isOnline, isSyncing, pendingCount, lastSyncError, drainSyncQueue } = useOffline();
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  // Content state
  const [entityType, setEntityType] = useState("article");
  const [primaryIntent, setPrimaryIntent] = useState("Introduce");
  const [outputFormat, setOutputFormat] = useState("feed");
  const [entityMeta, setEntityMeta] = useState<Record<string, string>>({
    category: "Editorial",
    year: "2024",
  });

  // Design state
  const [templateFamily, setTemplateFamily] = useState("Editorial Split");
  const [compositionType, setCompositionType] = useState("editorial_split");
  const [colorMode, setColorMode] = useState("Clean Editorial White");
  const [typographyMode, setTypographyMode] = useState("Mixed");
  const [format, setFormat] = useState("feed");

  // Specimen-driven design state
  const [specimenMode, setSpecimenMode] = useState(false);
  const [designSchool, setDesignSchool] = useState("");
  const [specimenSeed, setSpecimenSeed] = useState(1);
  const [selectedSpecimenId, setSelectedSpecimenId] = useState<string | null>(null);
  const [selectedSpecimenAtoms, setSelectedSpecimenAtoms] = useState<Record<string, string> | null>(null);

  // Copy state
  const [headline, setHeadline] = useState("The Future of Remote Collaboration");
  const [subline, setSubline] = useState("How distributed teams are rewriting the rules of creative work.");
  const [cta, setCta] = useState("Read the full story");
  const [metadata, setMetadata] = useState(["Editorial", "2024", "Workplace"]);
  const [itemImages, setItemImages] = useState<string[]>([]);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [useBrandVoice, setUseBrandVoice] = useState(true);

  // Image state
  const [imageUrl, setImageUrl] = useState(
    "https://readdy.ai/api/search-image?query=Professional%20editorial%20photography%20of%20a%20modern%20creative%20workspace%20with%20natural%20light%20and%20minimal%20decor%20on%20a%20warm%20neutral%20background&width=800&height=1000&seq=article1&orientation=portrait"
  );
  const [imageRole, setImageRole] = useState("Hero");
  const [cropZoom, setCropZoom] = useState(100);
  const [focalX, setFocalX] = useState(50);
  const [focalY, setFocalY] = useState(50);

  // Modal states
  const [cropStudioOpen, setCropStudioOpen] = useState(false);
  const [assetPackOpen, setAssetPackOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [compareModeOpen, setCompareModeOpen] = useState(false);
  const [compareVersion, setCompareVersion] = useState<{ id: number; version_number: number; snapshot: Record<string, unknown>; change_summary: string; created_at: string } | null>(null);

  // Layout state
  const [density, setDensity] = useState("Balanced");
  const [logoPosition, setLogoPosition] = useState("top-left");
  const [titleScale, setTitleScale] = useState("Standard");
  const [imageScale, setImageScale] = useState("Standard");
  const [spacing, setSpacing] = useState("Standard");
  const [greenUsage, setGreenUsage] = useState("Logo only");

  // Animation
  const [animation, setAnimation] = useState<CompositionAnimationState>(DEFAULT_ANIMATION_STATE);

  // Locks and approval
  const [locks, setLocks] = useState<Record<string, boolean>>({});
  const [approvalStatus, setApprovalStatus] = useState("draft");

  // Request approval modal
  const [requestApprovalOpen, setRequestApprovalOpen] = useState(false);
  const [reviewerEmail, setReviewerEmail] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [requestMessage, setRequestMessage] = useState("");
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [specimenGalleryOpen, setSpecimenGalleryOpen] = useState(false);

  // Collaboration panel states
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [activityLogOpen, setActivityLogOpen] = useState(false);
  const [artDirectionPreviewOpen, setArtDirectionPreviewOpen] = useState(false);
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  // Source pack banner
  const [sourcePackBanner, setSourcePackBanner] = useState<{ name: string; confidence: number } | null>(null);

  // Auto-save draft to IndexedDB every 30s when offline
  useEffect(() => {
    if (isOnline) return;
    const id = setInterval(() => {
      const draftId = assetId || `draft-${Date.now()}`;
      saveDraft({
        id: draftId,
        title: headline || "Untitled Asset",
        organizationId: organizationId !== null ? String(organizationId) : null,
        snapshot: {
          headline, subline, cta, metadata, templateFamily, colorMode,
          typographyMode, imageUrl, imageRole, entityType, primaryIntent,
          format: outputFormat, logoPosition, density, cropZoom, focalX, focalY,
          locks, animation, specimenMode, designSchool, selectedSpecimenId, selectedSpecimenAtoms,
        },
        updatedAt: Date.now(),
      }).catch(() => {});
    }, 30000);
    return () => clearInterval(id);
  }, [
    isOnline, assetId, headline, subline, cta, metadata, templateFamily,
    colorMode, typographyMode, imageUrl, imageRole, entityType, primaryIntent,
    outputFormat, logoPosition, density, cropZoom, focalX, focalY, locks,
    animation, organizationId, specimenMode, designSchool,
  ]);

  useEffect(() => {
    if (!isOnline) {
      setOfflineNotice("You are offline. Changes will be saved locally and synced when you reconnect.");
    } else if (pendingCount > 0) {
      setOfflineNotice(`${pendingCount} pending change${pendingCount > 1 ? "s" : ""} syncing...`);
      drainSyncQueue().then(() => setOfflineNotice(null)).catch(() => setOfflineNotice("Some changes failed to sync."));
    } else {
      setOfflineNotice(null);
    }
  }, [isOnline, pendingCount, drainSyncQueue]);

  useEffect(() => {
    if (!offlineNotice) return;
    const id = setTimeout(() => setOfflineNotice(null), 5000);
    return () => clearTimeout(id);
  }, [offlineNotice]);

  useEffect(() => {
    if (highlightCommentId && assetId) setCommentsOpen(true);
  }, [highlightCommentId, assetId]);

  // Presence system
  const presenceChannel = assetId ? `editor:${assetId}` : null;
  const { users: presenceUsers, updateCursor, setMyField, updateWorkingOn } = usePresence(presenceChannel || "");
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!updateWorkingOn) return;
    updateWorkingOn(assetId, headline || "Untitled Asset", "editing");
  }, [assetId, headline, updateWorkingOn]);

  useEffect(() => {
    if (!assetId) { setAnimation(DEFAULT_ANIMATION_STATE); return; }
    async function loadAnimation() {
      const { data } = await AssetService.getAsset(assetId);
      if (data?.animation_state) {
        try {
          const parsed = typeof data.animation_state === "string" ? JSON.parse(data.animation_state) : data.animation_state;
          if (parsed && typeof parsed === "object") setAnimation({ ...DEFAULT_ANIMATION_STATE, ...parsed });
        } catch { /* ignore */ }
      }
    }
    loadAnimation();
  }, [assetId]);

  const { containerRef: touchContainerRef, transform: touchTransform } = useTouchGestures({
    minScale: 0.5, maxScale: 3, onDoubleTap: () => {},
  });

  const { effectivePlan, hasReachedAssetLimit, canUseApprovalWorkflows, canUseVersionHistory, canUseAI } = useSubscription(organizationId);

  // Apply workspace preset defaults when creating a new asset
  useEffect(() => {
    if (assetId) return;
    const d = getPresetDefaults();
    setEntityType(d.entityType);
    setHeadline(d.headline);
    setSubline(d.subline);
    setCta(d.cta);
    setMetadata(d.metadata);
    setEntityMeta((prev) => ({ ...prev, category: d.metadata[0] || prev.category || "", year: d.metadata[1] || prev.year || "" }));
    setCompositionType(d.compositionType);
    setTemplateFamily(d.templateFamily);
    setColorMode(d.colorMode);
    setImageUrl(`https://readdy.ai/api/search-image?query=$%7BencodeURIComponent%28d.imageQuery%29%7D&width=800&height=1000&seq=${d.entityType}1&orientation=portrait`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resume draft from IndexedDB via navigation state
  useEffect(() => {
    const draftSnapshot = (location.state as Record<string, unknown> | null)?.draftSnapshot as Record<string, unknown> | undefined;
    if (!draftSnapshot) return;
    if (typeof draftSnapshot.headline === "string") setHeadline(draftSnapshot.headline);
    if (typeof draftSnapshot.subline === "string") setSubline(draftSnapshot.subline);
    if (typeof draftSnapshot.cta === "string") setCta(draftSnapshot.cta);
    if (Array.isArray(draftSnapshot.metadata)) setMetadata(draftSnapshot.metadata as string[]);
    if (typeof draftSnapshot.templateFamily === "string") setTemplateFamily(draftSnapshot.templateFamily);
    if (typeof draftSnapshot.colorMode === "string") setColorMode(draftSnapshot.colorMode);
    if (typeof draftSnapshot.typographyMode === "string") setTypographyMode(draftSnapshot.typographyMode);
    if (typeof draftSnapshot.imageUrl === "string") setImageUrl(draftSnapshot.imageUrl);
    if (typeof draftSnapshot.imageRole === "string") setImageRole(draftSnapshot.imageRole);
    if (typeof draftSnapshot.entityType === "string") setEntityType(draftSnapshot.entityType);
    if (typeof draftSnapshot.primaryIntent === "string") setPrimaryIntent(draftSnapshot.primaryIntent);
    if (typeof draftSnapshot.format === "string") { setFormat(draftSnapshot.format); setOutputFormat(draftSnapshot.format); }
    if (typeof draftSnapshot.logoPosition === "string") setLogoPosition(draftSnapshot.logoPosition);
    if (typeof draftSnapshot.density === "string") setDensity(draftSnapshot.density);
    if (typeof draftSnapshot.cropZoom === "number") setCropZoom(draftSnapshot.cropZoom as number);
    if (typeof draftSnapshot.focalX === "number") setFocalX(draftSnapshot.focalX as number);
    if (typeof draftSnapshot.focalY === "number") setFocalY(draftSnapshot.focalY as number);
    if (typeof draftSnapshot.compositionType === "string") setCompositionType(draftSnapshot.compositionType);
    if (typeof draftSnapshot.specimenMode === "boolean") setSpecimenMode(draftSnapshot.specimenMode as boolean);
    if (typeof draftSnapshot.designSchool === "string") setDesignSchool(draftSnapshot.designSchool);
    if (typeof draftSnapshot.selectedSpecimenId === "string") setSelectedSpecimenId(draftSnapshot.selectedSpecimenId);
    if (typeof draftSnapshot.selectedSpecimenAtoms === "object" && draftSnapshot.selectedSpecimenAtoms !== null) setSelectedSpecimenAtoms(draftSnapshot.selectedSpecimenAtoms as Record<string, string>);
    window.history.replaceState({}, document.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ingest Source Pack from navigation state
  useEffect(() => {
    const pack = (location.state as Record<string, unknown> | null)?.sourcePack as Record<string, unknown> | undefined;
    if (!pack) return;
    if (typeof pack.contentType === "string") setEntityType(pack.contentType);
    if (typeof pack.primaryIntent === "string") setPrimaryIntent(pack.primaryIntent);
    if (typeof pack.outputFormat === "string") { setOutputFormat(pack.outputFormat); setFormat(pack.outputFormat); }
    const packEntities = Array.isArray(pack.entities) ? pack.entities as Array<Record<string, unknown>> : [];
    if (packEntities.length > 0) {
      const first = packEntities[0];
      if (typeof first.title === "string") { setHeadline(first.title); setSubline(`Generated from Source Pack: ${first.title}`); }
    }
    const packAssets = Array.isArray(pack.assets) ? pack.assets as Array<Record<string, unknown>> : [];
    const firstApproved = packAssets.find((a) => a.approval_state === "approved" || a.rights_status === "approved");
    if (firstApproved?.thumbnail && typeof firstApproved.thumbnail === "string") { setImageUrl(firstApproved.thumbnail); setImageRole("Hero"); }
    const packClaims = Array.isArray(pack.claims) ? pack.claims as Array<Record<string, unknown>> : [];
    const claimTexts = packClaims.slice(0, 3).map((c) => (typeof c.claim_text === "string" ? c.claim_text : "")).filter(Boolean);
    if (claimTexts.length > 0) setMetadata(claimTexts);
    const intent = typeof pack.primaryIntent === "string" ? pack.primaryIntent : "Introduce";
    const ctas: Record<string, string> = { Introduce: "Discover more", Signal: "See now", Explain: "Learn more", Invite: "Join now", Celebrate: "Share the moment", Archive: "Browse the archive" };
    setCta(ctas[intent] || "Learn more");
    if (typeof pack.name === "string") setSourcePackBanner({ name: pack.name, confidence: typeof pack.confidence === "number" ? pack.confidence : 0 });
    window.history.replaceState({}, document.title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load existing asset from Supabase
  useEffect(() => {
    async function loadAsset() {
      if (!assetId) { setIsLoadingAsset(false); return; }
      setIsLoadingAsset(true);
      const { data } = await AssetService.getAsset(assetId);
      if (data && organizationId && String(data.organization_id) !== String(organizationId)) {
        setSaveError("Asset not found in the current organization.");
        setIsLoadingAsset(false);
        return;
      }

      if (data) {
        const asset = data as unknown as Record<string, unknown>;
        if (asset.entity_type) setEntityType(String(asset.entity_type));
        if (asset.primary_intent) setPrimaryIntent(String(asset.primary_intent));
        if (asset.format) { setFormat(String(asset.format)); setOutputFormat(String(asset.format)); }
        if (asset.template_family) setTemplateFamily(String(asset.template_family));
        if (asset.color_mode) setColorMode(String(asset.color_mode));
        if (asset.typography_mode) setTypographyMode(String(asset.typography_mode));
        if (asset.copy_headline) setHeadline(String(asset.copy_headline));
        if (asset.copy_subline) setSubline(String(asset.copy_subline));
        if (asset.copy_cta) setCta(String(asset.copy_cta));
        if (asset.image_url) setImageUrl(String(asset.image_url));
        if (asset.image_role) setImageRole(String(asset.image_role));
        if (asset.logo_position) setLogoPosition(String(asset.logo_position));
        if (asset.approval_status) setApprovalStatus(String(asset.approval_status));
        if (asset.specimen_id) setSelectedSpecimenId(String(asset.specimen_id));
        if (asset.copy_metadata) {
          try {
            const parsed = typeof asset.copy_metadata === "string" ? JSON.parse(asset.copy_metadata) : asset.copy_metadata;
            if (Array.isArray(parsed)) setMetadata(parsed.map(String));
            else if (typeof parsed === "object" && parsed !== null) {
              const metaObj = parsed as Record<string, string>;
              setEntityMeta(metaObj);
              setMetadata(Object.values(metaObj).filter((v) => typeof v === "string" && v.trim()));
            }
          } catch { /* ignore */ }
        }
        if (asset.item_images) {
          try {
            const parsed = typeof asset.item_images === "string" ? JSON.parse(asset.item_images) : asset.item_images;
            if (Array.isArray(parsed)) setItemImages(parsed.map(String));
          } catch { /* ignore */ }
        }
        if (asset.locked_fields) {
          try {
            const parsed = typeof asset.locked_fields === "string" ? JSON.parse(asset.locked_fields) : asset.locked_fields;
            if (typeof parsed === "object" && parsed !== null) setLocks(parsed as Record<string, boolean>);
          } catch { /* ignore */ }
        }
      } else if (organizationId) {
        setSaveError("Asset not found in the current organization.");
      }
      setIsLoadingAsset(false);
    }
    loadAsset();
  }, [assetId, organizationId]);

  const { instances: pluginInstances, savePlugins } = usePlugins(assetId);

  const toggleLock = useCallback((field: string) => {
    setLocks((prev) => ({ ...prev, [field]: !prev[field] }));
  }, []);

  const undo = useCallback(() => { console.log("Undo"); }, []);
  const redo = useCallback(() => { console.log("Redo"); }, []);
  const duplicate = useCallback(() => { console.log("Duplicate"); }, []);
  const compare = useCallback(() => { setVersionHistoryOpen(true); }, []);
  const regenerate = useCallback(() => { console.log("Regenerate respecting locks:", locks); }, [locks]);

  const syncMetaToArray = useCallback((meta: Record<string, string>) => {
    const active = Object.entries(meta).filter(([, v]) => v.trim()).map(([, v]) => v.trim());
    setMetadata((prev) => { const manual = prev.filter((p) => !Object.values(meta).includes(p)); return [...manual, ...active]; });
  }, []);

  function handleEntityMetaChange(newMeta: Record<string, string>) { setEntityMeta(newMeta); syncMetaToArray(newMeta); }

  function handleApplyCrop(newUrl: string, zoom: number, fx: number, fy: number) {
    if (newUrl && newUrl !== imageUrl) setImageUrl(newUrl);
    setCropZoom(zoom); setFocalX(fx); setFocalY(fy); setCropStudioOpen(false);
  }

  function handleSelectPack(pack: {
    entity_type: string; default_family_key?: string | null; default_color_mode: string | null;
    default_typography_mode: string | null; default_format: string | null; default_intent: string | null; default_template_family?: string;
  }) {
    setEntityType(pack.entity_type);
    const familyKey = pack.default_family_key || pack.default_template_family || "";
    if (familyKey) setTemplateFamily(familyKey);
    if (pack.default_color_mode) setColorMode(pack.default_color_mode);
    if (pack.default_typography_mode) setTypographyMode(pack.default_typography_mode);
    const fmt = pack.default_format || "feed";
    setFormat(fmt); setOutputFormat(fmt);
    if (pack.default_intent) setPrimaryIntent(pack.default_intent);
    setAssetPackOpen(false);
  }

  function handleRestoreVersion(snapshot: Record<string, unknown>) {
    if (snapshot.headline) setHeadline(String(snapshot.headline));
    if (snapshot.subline) setSubline(String(snapshot.subline));
    if (snapshot.cta) setCta(String(snapshot.cta));
    if (snapshot.metadata && Array.isArray(snapshot.metadata)) setMetadata(snapshot.metadata as string[]);
    if (snapshot.itemImages && Array.isArray(snapshot.itemImages)) setItemImages(snapshot.itemImages as string[]);
    if (snapshot.templateFamily) setTemplateFamily(String(snapshot.templateFamily));
    if (snapshot.colorMode) setColorMode(String(snapshot.colorMode));
    if (snapshot.typographyMode) setTypographyMode(String(snapshot.typographyMode));
    if (snapshot.format) { setFormat(String(snapshot.format)); setOutputFormat(String(snapshot.format)); }
    if (snapshot.imageUrl) setImageUrl(String(snapshot.imageUrl));
    if (snapshot.imageRole) setImageRole(String(snapshot.imageRole));
    if (snapshot.logoPosition) setLogoPosition(String(snapshot.logoPosition));
    if (snapshot.density) setDensity(String(snapshot.density));
    if (snapshot.titleScale) setTitleScale(String(snapshot.titleScale));
    if (snapshot.imageScale) setImageScale(String(snapshot.imageScale));
    if (snapshot.greenUsage) setGreenUsage(String(snapshot.greenUsage));
    if (typeof snapshot.cropZoom === "number") setCropZoom(snapshot.cropZoom as number);
    if (typeof snapshot.focalX === "number") setFocalX(snapshot.focalX as number);
    if (typeof snapshot.focalY === "number") setFocalY(snapshot.focalY as number);
    if (typeof snapshot.specimenMode === "boolean") setSpecimenMode(snapshot.specimenMode as boolean);
    if (typeof snapshot.designSchool === "string") setDesignSchool(snapshot.designSchool);
    if (typeof snapshot.selectedSpecimenId === "string") setSelectedSpecimenId(snapshot.selectedSpecimenId);
    if (typeof snapshot.selectedSpecimenAtoms === "object" && snapshot.selectedSpecimenAtoms !== null) setSelectedSpecimenAtoms(snapshot.selectedSpecimenAtoms as Record<string, string>);
    setVersionHistoryOpen(false); setCompareModeOpen(false);
  }

  function handleCompareVersion(version: { id: number; version_number: number; snapshot: Record<string, unknown>; change_summary: string; created_at: string }) {
    setCompareVersion(version); setVersionHistoryOpen(false); setCompareModeOpen(true);
  }

  const state: EditorState = {
    entityType, setEntityType, primaryIntent, setPrimaryIntent, outputFormat, setOutputFormat,
    entityMeta, setEntityMeta: handleEntityMetaChange,
    templateFamily, setTemplateFamily, compositionType, setCompositionType,
    colorMode, setColorMode, typographyMode, setTypographyMode, format, setFormat,
    specimenMode, setSpecimenMode, designSchool, setDesignSchool, specimenSeed, setSpecimenSeed,
    selectedSpecimenId, setSelectedSpecimenId, selectedSpecimenAtoms, setSelectedSpecimenAtoms,
    headline, setHeadline, subline, setSubline, cta, setCta,
    metadata, setMetadata, itemImages, setItemImages,
    showAlternatives, setShowAlternatives, useBrandVoice, setUseBrandVoice,
    imageUrl, setImageUrl, imageRole, setImageRole,
    cropZoom, setCropZoom, focalX, setFocalX, focalY, setFocalY,
    cropStudioOpen, setCropStudioOpen, assetPackOpen, setAssetPackOpen,
    exportModalOpen, setExportModalOpen, versionHistoryOpen, setVersionHistoryOpen,
    compareModeOpen, setCompareModeOpen, specimenGalleryOpen, setSpecimenGalleryOpen,
    compareVersion, setCompareVersion,
    density, setDensity, logoPosition, setLogoPosition,
    titleScale, setTitleScale, imageScale, setImageScale, spacing, setSpacing, greenUsage, setGreenUsage,
    animation, setAnimation, pluginInstances,
    locks, toggleLock, approvalStatus, setApprovalStatus,
    undo, redo, duplicate, compare, regenerate,
    setMyField, updateWorkingOn, activityLogOpen, setActivityLogOpen,
  };

  async function handleSave() {
    setSaveError(null);
    if (!assetId && hasReachedAssetLimit) { setSaveError("You have reached your monthly asset limit. Upgrade to Creator for unlimited assets."); return; }
    if (!assetId && !organizationId) { setSaveError("You must select an organization before saving a new asset."); return; }

    const assetData: Record<string, unknown> = {
      title: headline || "Untitled Asset", entity_type: entityType, template_family: templateFamily,
      primary_intent: primaryIntent, format: outputFormat, color_mode: colorMode, typography_mode: typographyMode,
      image_url: imageUrl, image_role: imageRole, copy_headline: headline, copy_subline: subline, copy_cta: cta,
      copy_metadata: JSON.stringify(metadata), item_images: JSON.stringify(itemImages), logo_position: logoPosition,
      approval_status: approvalStatus, locked_fields: JSON.stringify(locks), animation_state: JSON.stringify(animation),
      specimen_id: selectedSpecimenId,
    };

    if (!isOnline) {
      const draftId = assetId || `draft-${Date.now()}`;
      await saveDraft({ id: draftId, title: headline || "Untitled Asset", organizationId: organizationId !== null ? String(organizationId) : null, snapshot: { ...assetData, id: assetId ? parseInt(assetId) : undefined }, updatedAt: Date.now() });
      await pushSyncQueue({ type: assetId ? "update" : "save", payload: assetId ? { id: parseInt(assetId), ...assetData } : { ...assetData, organization_id: organizationId }, organizationId: organizationId !== null ? String(organizationId) : null, createdAt: Date.now(), attempts: 0, lastError: null });
      setOfflineNotice("Asset saved locally. Will sync when back online.");
      return;
    }

    if (assetId && organizationId) {
      const { data: existing } = await AssetService.getAsset(assetId);
      if (!existing || String(existing.organization_id) !== String(organizationId)) { setSaveError("Asset not found in the current organization."); return; }
    }

    if (!assetId && organizationId) assetData.organization_id = organizationId;

    let savedAssetId = assetId ? parseInt(assetId) : null;
    let actorRole = "editor";
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user && organizationId) {
        const { data: m } = await supabase.from("studio_organization_members").select("role").eq("user_id", user.id).eq("organization_id", organizationId).maybeSingle();
        if (m) actorRole = m.role;
      }
    } catch { /* ignore */ }

    try {
      if (assetId) {
        const { error: updateErr } = await AssetService.updateAsset(assetId, assetData);
        if (updateErr) throw new Error(updateErr);
      } else {
        const { data, error: insertErr } = await AssetService.createAsset(assetData as unknown as { organization_id: number | string; title: string });
        if (insertErr) throw new Error(insertErr);
        if (data) savedAssetId = data.id;
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Failed to save asset");
      return;
    }

    if (organizationId && savedAssetId) {
      if (assetId) analytics.asset.updated(organizationId, savedAssetId, { template_family: templateFamily, format: outputFormat });
      else analytics.asset.created(organizationId, savedAssetId, { template_family: templateFamily, format: outputFormat });
    }
    if (organizationId && savedAssetId) {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { data: m } = await supabase.from("studio_organization_members").select("role").eq("user_id", user.id).eq("organization_id", organizationId).maybeSingle();
          if (m) actorRole = m.role;
        }
      } catch { /* ignore */ }
      if (assetId) audit.asset.update(organizationId, actorRole, String(savedAssetId), headline || "Untitled Asset", { template_family: templateFamily, format: outputFormat });
      else audit.asset.create(organizationId, actorRole, String(savedAssetId), headline || "Untitled Asset", { template_family: templateFamily, format: outputFormat });
    }

    if (savedAssetId) await savePlugins();

    if (savedAssetId) {
      const { data: existing } = await supabase.from("studio_asset_versions").select("version_number").eq("asset_id", savedAssetId).order("version_number", { ascending: false }).limit(1);
      const nextVersion = (existing?.[0]?.version_number || 0) + 1;
      const snapshot = {
        headline, subline, cta, metadata, templateFamily, colorMode, typographyMode, format,
        imageUrl, imageRole, logoPosition, density, titleScale, imageScale, greenUsage,
        cropZoom, focalX, focalY, entityType, primaryIntent, entityMeta, itemImages,
        specimenMode, designSchool, selectedSpecimenId, selectedSpecimenAtoms,
      };
      await supabase.from("studio_asset_versions").insert([{ asset_id: savedAssetId, version_number: nextVersion, snapshot: JSON.stringify(snapshot), change_summary: `Manual save v${nextVersion}` }]);
      await AssetService.updateAsset(savedAssetId, { version_number: nextVersion });
    }

    setApprovalStatus("draft");
    setSaveError(null);
  }

  async function handleApprove() {
    setSaveError(null);
    setApprovalStatus("approved");
    if (!assetId) return;
    if (organizationId) {
      const { data: existing } = await AssetService.getAsset(assetId);
      if (!existing || String(existing.organization_id) !== String(organizationId)) { setSaveError("Asset not found in the current organization."); setApprovalStatus("draft"); return; }
    }
    const { error } = await AssetService.updateAssetStatus(assetId, { approval_status: "approved" });
    if (error) { setSaveError(error); setApprovalStatus("draft"); return; }
    if (organizationId) {
      let actorRole = "editor";
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) { const { data: m } = await supabase.from("studio_organization_members").select("role").eq("user_id", user.id).eq("organization_id", organizationId).maybeSingle(); if (m) actorRole = m.role; }
      } catch { /* ignore */ }
      audit.asset.approve(organizationId, actorRole, assetId, headline || "Untitled Asset");
      analytics.asset.approved(organizationId, parseInt(assetId), { template_family: templateFamily });
      workflowTriggers.assetApproved(organizationId, assetId, headline || "Untitled Asset").catch(() => {});
    }
  }

  function handleExport() {
    setExportModalOpen(true);
    if (organizationId && assetId) {
      let actorRole = "editor";
      supabase.auth.getUser().then(({ data: { user } }) => {
        if (user) {
          supabase.from("studio_organization_members").select("role").eq("user_id", user.id).eq("organization_id", organizationId).maybeSingle()
            .then(({ data: m }) => {
              if (m) actorRole = m.role;
              audit.asset.export(organizationId, actorRole, assetId, headline || "Untitled Asset", outputFormat);
              analytics.asset.exported(organizationId, parseInt(assetId), { output_format: outputFormat });
            });
        }
      });
    }
  }

  async function submitApprovalRequest() {
    if (!assetId) { setRequestError("You must save the asset before requesting approval."); return; }
    if (!organizationId) { setRequestError("Select an organization to send approval requests."); return; }
    if (!reviewerEmail.trim() || !reviewerEmail.includes("@")) { setRequestError("Enter a valid reviewer email address."); return; }
    setRequestSubmitting(true); setRequestError(null);
    const { data: existingAsset } = await AssetService.getAsset(assetId);
    if (!existingAsset || String(existingAsset.organization_id) !== String(organizationId)) { setRequestError("Asset not found in the current organization."); setRequestSubmitting(false); return; }
    const token = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
    const { error: insertErr } = await supabase.from("studio_approval_requests").insert([{ asset_id: parseInt(assetId), token, reviewer_email: reviewerEmail.trim(), reviewer_name: reviewerName.trim() || null, message: requestMessage.trim() || null, organization_id: organizationId, status: "pending" }]);
    if (insertErr) { setRequestError(insertErr.message); setRequestSubmitting(false); return; }
    let actorRole = "editor";
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) { const { data: m } = await supabase.from("studio_organization_members").select("role").eq("user_id", user.id).eq("organization_id", organizationId).maybeSingle(); if (m) actorRole = m.role; }
    } catch { /* ignore */ }
    audit.asset.approve(organizationId, actorRole, assetId, headline || "Untitled Asset", `Approval requested by ${reviewerEmail.trim()}`);
    analytics.asset.approved(organizationId, parseInt(assetId), { reviewer_email: reviewerEmail.trim() });
    try {
      await supabase.from("studio_notifications").insert({ organization_id: organizationId, type: "approval_request", title: "Approval requested", body: `Your review was requested for "${headline || "Untitled Asset"}" by ${reviewerEmail.trim()}.`, actor_name: reviewerName.trim() || reviewerEmail.trim(), actor_email: reviewerEmail.trim(), asset_id: parseInt(assetId), request_id: null });
    } catch { /* best effort */ }
    setRequestApprovalOpen(false); setReviewerEmail(""); setReviewerName(""); setRequestMessage(""); setRequestSubmitting(false);
    setSaveError("Approval request sent successfully.");
    setTimeout(() => setSaveError(null), 3000);
  }

  function CanvasContent({ isMobileView }: { isMobileView?: boolean }) {
    return (
      <div
        ref={isMobileView ? touchContainerRef : canvasContainerRef}
        className={`w-full h-full relative ${isMobileView ? "touch-none" : ""}`}
        style={isMobileView ? { transform: `scale(${touchTransform.scale}) translate(${touchTransform.translateX}px, ${touchTransform.translateY}px)`, transformOrigin: "center center" } : undefined}
        onMouseMove={isMobileView ? undefined : (e) => {
          const rect = canvasContainerRef.current?.getBoundingClientRect();
          if (!rect) return;
          updateCursor(((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100);
        }}
      >
        <Canvas state={state} />
        <PresenceOverlay users={presenceUsers} containerRef={isMobileView ? touchContainerRef : canvasContainerRef} />
        <CanvasComments assetId={assetId} containerRef={isMobileView ? touchContainerRef : canvasContainerRef} isActive={commentsOpen} onToggleActive={() => setCommentsOpen(!commentsOpen)} highlightCommentId={highlightCommentId} />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-paper font-inter overflow-hidden">
      {offlineNotice && (
        <div className={`shrink-0 px-4 py-2 flex items-center gap-2 border-b ${!isOnline ? "bg-amber-50 border-amber-200" : isSyncing ? "bg-sky-50 border-sky-200" : lastSyncError ? "bg-red-50 border-red-200" : "bg-emerald-50 border-emerald-200"}`}>
          {!isOnline ? <WifiOff className="w-4 h-4 text-amber-600 shrink-0" /> : isSyncing ? <SyncIcon className="w-4 h-4 text-sky-600 shrink-0 animate-spin" /> : lastSyncError ? <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" /> : <Cloud className="w-4 h-4 text-emerald-600 shrink-0" />}
          <p className={`text-xs font-inter flex-1 ${!isOnline ? "text-amber-800" : isSyncing ? "text-sky-800" : lastSyncError ? "text-red-700" : "text-emerald-800"}`}>{offlineNotice}</p>
          {pendingCount > 0 && !isSyncing && <button onClick={() => drainSyncQueue()} className="text-[10px] font-inter font-medium text-sky-700 hover:text-sky-900 px-2 py-1 rounded hover:bg-sky-100 transition-colors">Sync now</button>}
          <button onClick={() => setOfflineNotice(null)} className="text-[10px] text-metadata-grey font-inter font-medium hover:text-ink-black px-2 py-1 rounded hover:bg-black/5 transition-colors">Dismiss</button>
        </div>
      )}

      {!assetId && !organizationId && (
        <div className="shrink-0 bg-amber-50 border-b border-amber-200 px-4 py-3 flex items-center gap-3">
          <Building2 className="w-4 h-4 text-amber-600 shrink-0" />
          <p className="text-xs text-amber-800 font-inter flex-1">Select an organization from the navbar dropdown to save this new asset.</p>
          <button onClick={() => setSaveError(null)} className="text-[10px] text-amber-700 font-inter font-medium hover:text-amber-900 px-2 py-1 rounded hover:bg-amber-100 transition-colors">Dismiss</button>
        </div>
      )}

      {!assetId && hasReachedAssetLimit && (
        <div className="shrink-0"><UpgradeBanner feature="Creating more assets" requiredPlan="Creator" currentPlan={effectivePlan} compact /></div>
      )}

      {saveError && (
        <div className="shrink-0 bg-red-50 border-b border-red-200 px-4 py-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <p className="text-xs text-red-700 font-inter flex-1">{saveError}</p>
          <button onClick={() => setSaveError(null)} className="text-[10px] text-red-600 font-inter font-medium hover:text-red-800 px-2 py-1 rounded hover:bg-red-100 transition-colors">Dismiss</button>
        </div>
      )}

      {sourcePackBanner && (
        <div className="shrink-0 bg-emerald-50 border-b border-emerald-200 px-4 py-3 flex items-center gap-3">
          <PackageOpen className="w-4 h-4 text-emerald-600 shrink-0" />
          <p className="text-xs text-emerald-800 font-inter flex-1">Source Pack loaded: <span className="font-semibold">{sourcePackBanner.name}</span> (confidence {sourcePackBanner.confidence}%)</p>
          <button onClick={() => setSourcePackBanner(null)} className="text-[10px] text-emerald-700 font-inter font-medium hover:text-emerald-900 px-2 py-1 rounded hover:bg-emerald-100 transition-colors">Dismiss</button>
        </div>
      )}

      {isLoadingAsset && (
        <div className="fixed inset-0 z-[60] bg-paper/90 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-easel-green animate-spin mb-3" />
          <p className="text-sm text-metadata-grey font-inter">Loading asset...</p>
        </div>
      )}

      {isMobile ? (
        <>
          <MobileEditorLayout state={state} onSave={handleSave} onExport={handleExport} onApprove={handleApprove} assetId={assetId}>
            <CanvasContent isMobileView />
          </MobileEditorLayout>
          {cropStudioOpen && <ImageCropStudio imageUrl={imageUrl} onClose={() => setCropStudioOpen(false)} onApply={handleApplyCrop} currentZoom={cropZoom} currentFocalX={focalX} currentFocalY={focalY} />}
          {assetPackOpen && <AssetPackSelector isOpen={assetPackOpen} onClose={() => setAssetPackOpen(false)} onSelectPack={handleSelectPack} />}
          {exportModalOpen && <ExportModal isOpen={exportModalOpen} onClose={() => setExportModalOpen(false)} editorState={state} assetTitle={headline || "easel-asset"} />}
          {specimenGalleryOpen && <SpecimenGalleryModal isOpen={specimenGalleryOpen} onClose={() => setSpecimenGalleryOpen(false)} state={state} />}
          {versionHistoryOpen && <VersionHistory isOpen={versionHistoryOpen} onClose={() => setVersionHistoryOpen(false)} assetId={assetId} onRestore={handleRestoreVersion} onCompare={handleCompareVersion} />}
          {compareModeOpen && <CompareMode isOpen={compareModeOpen} onClose={() => { setCompareModeOpen(false); setCompareVersion(null); }} currentState={state} compareVersion={compareVersion} />}
          {artDirectionPreviewOpen && <ArtDirectionPreviewPanel organizationId={organizationId} isOpen={artDirectionPreviewOpen} onClose={() => setArtDirectionPreviewOpen(false)} />}
          {requestApprovalOpen && (
            <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/30 p-4">
              <div className="bg-white rounded-xl w-full max-w-md shadow-lg mx-4">
                <div className="flex items-center justify-between p-5 border-b border-soft-grey">
                  <div><h2 className="font-garamond text-lg font-semibold text-ink-black">Request Approval</h2><p className="text-xs text-metadata-grey mt-0.5">Send this asset to a reviewer for approval.</p></div>
                  <button onClick={() => { setRequestApprovalOpen(false); setRequestError(null); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <div className="p-5 space-y-4">
                  {!canUseApprovalWorkflows && <UpgradeBanner feature="Approval workflows" requiredPlan="Team" currentPlan={effectivePlan} compact />}
                  {!assetId && <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">Save the asset before requesting approval.</div>}
                  {!organizationId && <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">Select an organization from the navbar to send approval requests.</div>}
                  {requestError && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{requestError}</div>}
                  {canUseApprovalWorkflows && (
                    <>
                      <div><label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Reviewer Email <span className="text-red-500">*</span></label><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" /><input type="email" value={reviewerEmail} onChange={(e) => setReviewerEmail(e.target.value)} placeholder="reviewer@example.com" className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green" /></div></div>
                      <div><label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Reviewer Name</label><input type="text" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder="Jane Doe" className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green" /></div>
                      <div><label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Message</label><textarea value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} rows={3} placeholder="Add context or instructions for the reviewer..." maxLength={500} className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none" /><div className="text-right text-[10px] text-metadata-grey mt-1">{requestMessage.length}/500</div></div>
                    </>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button onClick={() => { setRequestApprovalOpen(false); setRequestError(null); }} className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors">Cancel</button>
                    {canUseApprovalWorkflows && <button onClick={submitApprovalRequest} disabled={!assetId || !organizationId || requestSubmitting} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50">{requestSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}Send Request</button>}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="flex-1 flex overflow-hidden">
          <aside
            className={`shrink-0 bg-white border-r border-soft-grey overflow-hidden transition-all duration-300 ${
              leftCollapsed ? "w-0 border-r-0" : "w-[280px]"
            }`}
          >
            {!leftCollapsed && (
              <Suspense fallback={<div className="w-[280px] h-full bg-white" />}>
                <LeftPanel state={state} organizationId={organizationId} />
              </Suspense>
            )}
          </aside>

          <main className="flex-1 overflow-hidden relative" data-canvas-preview>
            {/* Left panel toggle */}
            <button
              onClick={() => setLeftCollapsed(!leftCollapsed)}
              className={`absolute top-1/2 -translate-y-1/2 z-20 w-5 h-12 bg-white border border-soft-grey flex items-center justify-center hover:bg-soft-grey/30 transition-all duration-300 ${
                leftCollapsed ? "left-0 rounded-r-lg" : "left-0 rounded-r-lg border-l-0"
              }`}
              title={leftCollapsed ? "Show left panel" : "Hide left panel"}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`text-metadata-grey transition-transform duration-300 ${leftCollapsed ? "" : "rotate-180"}`}
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>

            {/* Right panel toggle */}
            <button
              onClick={() => setRightCollapsed(!rightCollapsed)}
              className={`absolute top-1/2 -translate-y-1/2 z-20 w-5 h-12 bg-white border border-soft-grey flex items-center justify-center hover:bg-soft-grey/30 transition-all duration-300 ${
                rightCollapsed ? "right-0 rounded-l-lg" : "right-0 rounded-l-lg border-r-0"
              }`}
              title={rightCollapsed ? "Show right panel" : "Hide right panel"}
            >
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`text-metadata-grey transition-transform duration-300 ${rightCollapsed ? "rotate-180" : ""}`}
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>

            <div className="absolute top-3 right-3 z-10 flex items-center gap-1">
              <button onClick={() => setCommentsOpen(!commentsOpen)} className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-inter font-semibold transition-colors whitespace-nowrap border ${commentsOpen ? "bg-wk-green text-white border-wk-green" : "bg-white text-wk-metaGrey border-wk-softGrey hover:text-wk-ink"}`} title="Canvas comments">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                Comments
              </button>
              <button onClick={() => setActivityLogOpen(!activityLogOpen)} className={`flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-inter font-semibold transition-colors whitespace-nowrap border ${activityLogOpen ? "bg-ink-black text-white border-ink-black" : "bg-white text-metadata-grey border-wk-softGrey hover:text-ink-black"}`} title="Activity log">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8v4l3 3"/><circle cx="12" cy="12" r="10"/></svg>
                Activity
              </button>
              <button onClick={() => setArtDirectionPreviewOpen(true)} className="flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-inter font-semibold transition-colors whitespace-nowrap border bg-white text-[#c45d3a] border-[#c45d3a]/30 hover:bg-[#c45d3a]/5" title="Art Direction Templates Preview">
                <i className="ri-compass-3-line" style={{ fontSize: 12 }} />
                Art Direction
              </button>
            </div>

            {presenceUsers.length > 0 && (
              <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                {presenceUsers.slice(0, 4).map((u) => (
                  <div key={u.userId} className="w-6 h-6 rounded-full border-2 border-white flex items-center justify-center text-[9px] font-inter font-bold text-white shadow-sm" style={{ backgroundColor: u.color }} title={`${u.name} is here${u.activeField ? ` — editing ${u.activeField}` : ""}`}>
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                ))}
                <span className="text-[10px] font-inter text-wk-metaGrey ml-1">{presenceUsers.length} editing</span>
                {presenceUsers.some((u) => u.activeField !== null) && (
                  <span className="text-[10px] font-inter px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                    {presenceUsers.filter((u) => u.activeField !== null).length} field{presenceUsers.filter((u) => u.activeField !== null).length > 1 ? "s" : ""} active
                  </span>
                )}
              </div>
            )}

            <div ref={canvasContainerRef} className="w-full h-full relative" onMouseMove={(e) => {
              const rect = canvasContainerRef.current?.getBoundingClientRect();
              if (!rect) return;
              updateCursor(((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100);
            }}>
              <Canvas state={state} />
              <PresenceOverlay users={presenceUsers} containerRef={canvasContainerRef} />
              <CanvasComments assetId={assetId} containerRef={canvasContainerRef} isActive={commentsOpen} onToggleActive={() => setCommentsOpen(!commentsOpen)} highlightCommentId={highlightCommentId} />
              <AssetActivityLog assetId={assetId} assetName={headline || "Untitled Asset"} isOpen={activityLogOpen} onClose={() => setActivityLogOpen(false)} />
            </div>
          </main>

          <aside
            className={`shrink-0 border-l border-soft-grey overflow-hidden transition-all duration-300 ${
              rightCollapsed ? "w-0 border-l-0" : "w-[320px]"
            }`}
          >
            {!rightCollapsed && (
              <Suspense fallback={<div className="w-[320px] h-full bg-white" />}>
                <RightPanel state={state} presenceUsers={presenceUsers} assetId={assetId} />
              </Suspense>
            )}
          </aside>
        </div>
      )}

      {!isMobile && <BottomBar state={state} onSave={handleSave} onExport={handleExport} onApprove={handleApprove} onRequestApproval={() => setRequestApprovalOpen(true)} />}

      {!isMobile && (
        <>
          {cropStudioOpen && <ImageCropStudio imageUrl={imageUrl} onClose={() => setCropStudioOpen(false)} onApply={handleApplyCrop} currentZoom={cropZoom} currentFocalX={focalX} currentFocalY={focalY} />}
          {assetPackOpen && <AssetPackSelector isOpen={assetPackOpen} onClose={() => setAssetPackOpen(false)} onSelectPack={handleSelectPack} />}
          {exportModalOpen && <ExportModal isOpen={exportModalOpen} onClose={() => setExportModalOpen(false)} editorState={state} assetTitle={headline || "easel-asset"} />}
          {specimenGalleryOpen && <SpecimenGalleryModal isOpen={specimenGalleryOpen} onClose={() => setSpecimenGalleryOpen(false)} state={state} />}
          {versionHistoryOpen && <VersionHistory isOpen={versionHistoryOpen} onClose={() => setVersionHistoryOpen(false)} assetId={assetId} onRestore={handleRestoreVersion} onCompare={handleCompareVersion} />}
          {compareModeOpen && <CompareMode isOpen={compareModeOpen} onClose={() => { setCompareModeOpen(false); setCompareVersion(null); }} currentState={state} compareVersion={compareVersion} />}
          {requestApprovalOpen && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/30 p-4">
              <div className="bg-white rounded-xl w-full max-w-md shadow-lg">
                <div className="flex items-center justify-between p-5 border-b border-soft-grey">
                  <div><h2 className="font-garamond text-lg font-semibold text-ink-black">Request Approval</h2><p className="text-xs text-metadata-grey mt-0.5">Send this asset to a reviewer for approval.</p></div>
                  <button onClick={() => { setRequestApprovalOpen(false); setRequestError(null); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-metadata-grey hover:text-ink-black hover:bg-soft-grey/50 transition-colors"><X className="w-4 h-4" /></button>
                </div>
                <div className="p-5 space-y-4">
                  {!canUseApprovalWorkflows && <UpgradeBanner feature="Approval workflows" requiredPlan="Team" currentPlan={effectivePlan} compact />}
                  {!assetId && <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">Save the asset before requesting approval.</div>}
                  {!organizationId && <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">Select an organization from the navbar to send approval requests.</div>}
                  {requestError && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{requestError}</div>}
                  {canUseApprovalWorkflows && (
                    <>
                      <div><label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Reviewer Email <span className="text-red-500">*</span></label><div className="relative"><Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-metadata-grey" /><input type="email" value={reviewerEmail} onChange={(e) => setReviewerEmail(e.target.value)} placeholder="reviewer@example.com" className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green" /></div></div>
                      <div><label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Reviewer Name</label><input type="text" value={reviewerName} onChange={(e) => setReviewerName(e.target.value)} placeholder="Jane Doe" className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green" /></div>
                      <div><label className="block text-xs font-medium text-ink-black mb-1.5 font-inter">Message</label><textarea value={requestMessage} onChange={(e) => setRequestMessage(e.target.value)} rows={3} placeholder="Add context or instructions for the reviewer..." maxLength={500} className="w-full px-3 py-2.5 rounded-lg border border-soft-grey bg-white text-sm font-inter text-ink-black focus:outline-none focus:border-easel-green resize-none" /><div className="text-right text-[10px] text-metadata-grey mt-1">{requestMessage.length}/500</div></div>
                    </>
                  )}
                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button onClick={() => { setRequestApprovalOpen(false); setRequestError(null); }} className="px-4 py-2 rounded-lg text-sm font-inter text-metadata-grey hover:text-ink-black hover:bg-soft-grey/30 transition-colors">Cancel</button>
                    {canUseApprovalWorkflows && <button onClick={submitApprovalRequest} disabled={!assetId || !organizationId || requestSubmitting} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-inter font-medium bg-ink-black text-white hover:bg-soft-black transition-colors disabled:opacity-50">{requestSubmitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}Send Request</button>}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function StudioEditor() {
  return <EditorPage />;
}
