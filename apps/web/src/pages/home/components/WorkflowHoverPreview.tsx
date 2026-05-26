export default function WorkflowHoverPreview({ step }: { step: number }) {
  if (step === 0) {
    // Step 01: AI Copy Generation
    return (
      <div className="absolute inset-0 bg-wk-paper p-3 flex flex-col gap-2.5 animate-in">
        {/* Entity selector */}
        <div className="flex gap-1.5">
          <span className="text-[8px] font-inter font-medium px-1.5 py-0.5 rounded-wkSm bg-wk-green/15 text-wk-green border border-wk-green/25">Artist</span>
          <span className="text-[8px] font-inter font-medium px-1.5 py-0.5 rounded-wkSm bg-white text-wk-meta-grey border border-wk-soft-grey">Release</span>
          <span className="text-[8px] font-inter font-medium px-1.5 py-0.5 rounded-wkSm bg-white text-wk-meta-grey border border-wk-soft-grey">Essay</span>
        </div>

        {/* Generated copy panel */}
        <div className="flex-1 bg-white rounded-wkLg border border-wk-soft-grey p-2.5 flex flex-col gap-2">
          <div className="text-[7px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider">Generated Copy</div>

          {/* Headline with typing effect */}
          <div className="overflow-hidden">
            <div
              className="font-garamond text-sm font-semibold text-wk-ink leading-tight whitespace-nowrap"
              style={{ animation: 'typing 6s steps(18, end) infinite' }}
            >
              Nova Studio drops
              <span
                className="inline-block w-[2px] h-3 bg-wk-green ml-0.5 align-middle"
                style={{ animation: 'blink-cursor 0.8s step-end infinite' }}
              />
            </div>
          </div>

          {/* Subline fade in */}
          <p
            className="text-[9px] text-wk-meta-grey font-inter leading-relaxed"
            style={{ animation: 'fade-slide-up 6s ease-in-out 1.5s infinite', animationFillMode: 'both' }}
          >
            Redefining modern brand storytelling at scale
          </p>

          {/* CTA chip */}
          <div
            className="mt-auto inline-flex items-center gap-1 px-2 py-1 rounded-wkSm bg-wk-green/10 border border-wk-green/20 w-fit"
            style={{ animation: 'fade-slide-up 6s ease-in-out 2.5s infinite', animationFillMode: 'both' }}
          >
            <span className="text-[8px] font-inter font-medium text-wk-green">Read profile →</span>
          </div>
        </div>

        {/* Score badge */}
        <div
          className="flex items-center gap-1.5 self-end"
          style={{ animation: 'fade-slide-up 6s ease-in-out 3s infinite', animationFillMode: 'both' }}
        >
          <div className="w-5 h-5 rounded-full bg-wk-green/10 flex items-center justify-center border border-wk-green/20">
            <span className="text-[8px] font-inter font-bold text-wk-green">87</span>
          </div>
          <span className="text-[8px] font-inter text-wk-meta-grey">AI Score</span>
        </div>
      </div>
    );
  }

  if (step === 1) {
    // Step 02: Refine in Editor
    return (
      <div className="absolute inset-0 bg-wk-paper p-2.5 flex flex-col gap-2">
        {/* Format switcher */}
        <div className="flex gap-1">
          {['Feed', 'Story', 'Portrait', 'Print'].map((label, i) => (
            <span
              key={label}
              className={`text-[8px] font-inter font-medium px-2 py-0.5 rounded-wkSm transition-all ${
                i === 0
                  ? 'bg-wk-ink text-white'
                  : 'bg-white text-wk-meta-grey border border-wk-soft-grey'
              }`}
              style={
                i === 1
                  ? { animation: 'highlight-cycle 6s ease-in-out 1.5s infinite' }
                  : i === 2
                    ? { animation: 'highlight-cycle 6s ease-in-out 3s infinite' }
                    : undefined
              }
            >
              {label}
            </span>
          ))}
        </div>

        {/* Canvas preview */}
        <div className="flex-1 rounded-wkLg bg-wk-plum relative overflow-hidden flex flex-col justify-end p-3">
          <span
            className="text-[7px] font-inter font-semibold uppercase tracking-wider text-wk-green mb-1"
            style={{ animation: 'fade-slide-up 6s ease-in-out 0.3s infinite', animationFillMode: 'both' }}
          >
            Brand Profile
          </span>
          <h3
            className="font-garamond text-sm font-semibold text-white leading-tight mb-1"
            style={{ animation: 'fade-slide-up 6s ease-in-out 0.6s infinite', animationFillMode: 'both' }}
          >
            Nova Studio
          </h3>
          <p
            className="text-[8px] text-white/70 font-inter leading-relaxed"
            style={{ animation: 'fade-slide-up 6s ease-in-out 0.9s infinite', animationFillMode: 'both' }}
          >
            Brand storytelling that hits differently
          </p>

          {/* Selection outline pulses */}
          <div
            className="absolute inset-2 border-2 border-dashed border-wk-green/30 rounded-wkSm pointer-events-none"
            style={{ animation: 'scale-in-out 6s ease-in-out 1.2s infinite' }}
          />
        </div>

        {/* Bottom toolbar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-wkSm bg-wk-soft-grey" />
            <div className="w-3 h-3 rounded-wkSm bg-wk-soft-grey" />
            <div className="w-3 h-3 rounded-wkSm bg-wk-soft-grey" />
          </div>
          <span className="text-[8px] font-inter text-wk-meta-grey">v7</span>
        </div>
      </div>
    );
  }

  if (step === 2) {
    // Step 03: Review as a Team
    return (
      <div className="absolute inset-0 bg-wk-paper p-2.5 flex flex-col gap-2">
        {/* Asset preview strip */}
        <div className="h-16 rounded-wkLg bg-wk-plum flex items-center justify-center relative overflow-hidden">
          <span className="text-[8px] font-garamond text-white/80">Nova Studio — Brand Profile</span>
          <div
            className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-wkSm bg-wk-green text-wk-ink text-[7px] font-inter font-semibold"
            style={{ animation: 'fade-slide-up 6s ease-in-out 0.5s infinite', animationFillMode: 'both' }}
          >
            Pending
          </div>
        </div>

        {/* Comment thread */}
        <div className="flex-1 bg-white rounded-wkLg border border-wk-soft-grey p-2 flex flex-col gap-1.5 overflow-hidden">
          <div className="text-[7px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-0.5">Comments</div>

          {/* Comment 1 */}
          <div
            className="flex items-start gap-1.5"
            style={{ animation: 'fade-slide-up 6s ease-in-out 1s infinite', animationFillMode: 'both' }}
          >
            <div className="w-5 h-5 rounded-full bg-wk-rust/15 flex items-center justify-center shrink-0">
              <span className="text-[7px] font-inter font-bold text-wk-rust">AO</span>
            </div>
            <div className="min-w-0">
              <span className="text-[8px] font-inter font-medium text-wk-ink block">Jordan Chen</span>
              <p className="text-[8px] text-wk-meta-grey font-inter truncate">Love the headline. Ship it.</p>
            </div>
          </div>

          {/* Comment 2 */}
          <div
            className="flex items-start gap-1.5"
            style={{ animation: 'fade-slide-up 6s ease-in-out 2s infinite', animationFillMode: 'both' }}
          >
            <div className="w-5 h-5 rounded-full bg-wk-blue/15 flex items-center justify-center shrink-0">
              <span className="text-[7px] font-inter font-bold text-wk-blue">DM</span>
            </div>
            <div className="min-w-0">
              <span className="text-[8px] font-inter font-medium text-wk-ink block">Sam Rivera</span>
              <p className="text-[8px] text-wk-meta-grey font-inter truncate">Can we try a softer green?</p>
            </div>
          </div>

          {/* Approval action */}
          <div
            className="flex items-center gap-2 mt-auto pt-1"
            style={{ animation: 'fade-slide-up 6s ease-in-out 3.5s infinite', animationFillMode: 'both' }}
          >
            <span className="flex-1 text-center text-[8px] font-inter font-medium text-wk-green bg-wk-green/10 py-1 rounded-wkSm border border-wk-green/20">Approve</span>
            <span className="flex-1 text-center text-[8px] font-inter font-medium text-wk-rust bg-wk-rust/10 py-1 rounded-wkSm border border-wk-rust/20">Reject</span>
          </div>
        </div>
      </div>
    );
  }

  // Step 04: Export Everywhere
  return (
    <div className="absolute inset-0 bg-wk-paper p-2.5 flex flex-col gap-2">
      {/* Format options */}
      <div className="text-[7px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider">
        Export Format
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {['PNG', 'JPEG', 'PDF'].map((format, i) => (
          <div
            key={format}
            className={`rounded-wkSm border p-2 text-center transition-all ${
              i === 0
                ? 'bg-wk-ink text-white border-wk-ink'
                : 'bg-white text-wk-meta-grey border-wk-soft-grey'
            }`}
            style={
              i === 1
                ? { animation: 'highlight-cycle 6s ease-in-out 2s infinite' }
                : undefined
            }
          >
            <span className="text-[9px] font-inter font-medium">{format}</span>
          </div>
        ))}
      </div>

      {/* Resolution */}
      <div className="text-[7px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mt-1">
        Resolution
      </div>
      <div className="flex gap-1.5">
        <span className="flex-1 text-center text-[8px] font-inter font-medium text-wk-ink bg-white border border-wk-soft-grey py-1 rounded-wkSm">1080×1080</span>
        <span className="flex-1 text-center text-[8px] font-inter font-medium text-wk-ink bg-white border border-wk-soft-grey py-1 rounded-wkSm">1080×1920</span>
      </div>

      {/* Export progress */}
      <div className="mt-auto bg-white rounded-wkLg border border-wk-soft-grey p-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-inter text-wk-meta-grey">maya-amolo-feed.png</span>
          <span
            className="text-[8px] font-inter font-medium text-wk-green"
            style={{ animation: 'fade-slide-up 6s ease-in-out 3s infinite', animationFillMode: 'both' }}
          >
            Ready
          </span>
        </div>
        <div className="h-1 rounded-full bg-wk-soft-grey overflow-hidden">
          <div
            className="h-full rounded-full bg-wk-green"
            style={{ animation: 'progress-bar 6s ease-in-out 1s infinite' }}
          />
        </div>
        <div
          className="flex items-center gap-1"
          style={{ animation: 'fade-slide-up 6s ease-in-out 4s infinite', animationFillMode: 'both' }}
        >
          <span className="text-[8px] font-inter text-wk-meta-grey">2 more files queued</span>
          <span className="ml-auto w-2 h-2 rounded-full bg-wk-green animate-pulse" />
        </div>
      </div>
    </div>
  );
}