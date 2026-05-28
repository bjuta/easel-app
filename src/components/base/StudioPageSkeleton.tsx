import { SkeletonBlock } from "./SkeletonBlock";

/**
 * StudioPageSkeleton — shown as the Suspense fallback inside StudioLayout's
 * content area. The parent layout div already handles pt-12 and dynamic
 * marginLeft, so this component only needs to fill the content area.
 */
export function StudioPageSkeleton() {
  return (
    <div className="min-h-[calc(100vh-3rem)] bg-paper p-4 md:p-6 space-y-4">
      <SkeletonBlock className="h-7 rounded w-1/4 max-w-xs" />
      <SkeletonBlock className="h-4 rounded w-1/3 max-w-sm" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <SkeletonBlock key={i} className="h-40 rounded-lg border border-soft-grey" />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <SkeletonBlock className="h-56 rounded-lg border border-soft-grey" />
        <SkeletonBlock className="h-56 rounded-lg border border-soft-grey" />
      </div>
    </div>
  );
}