import { SkeletonBlock } from "./SkeletonBlock";

export function StudioPageSkeleton() {
  return (
    <div className="min-h-screen bg-paper flex">
      {/* Sidebar placeholder */}
      <div className="w-14 shrink-0 bg-white border-r border-soft-grey hidden md:flex flex-col items-center py-4 gap-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <SkeletonBlock key={i} className="w-8 h-8 rounded-lg" />
        ))}
      </div>
      <div className="flex-1 md:ml-14 flex flex-col">
        {/* Content area */}
        <div className="flex-1 p-4 md:p-6 space-y-4">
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
      </div>
    </div>
  );
}