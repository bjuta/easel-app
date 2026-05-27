export default function AnimatedStudioPreview() {
  return (
    <div className="relative">
      {/* Main editor window */}
      <div className="relative rounded-wkXl border border-wk-soft-grey/60 bg-white/90 backdrop-blur-sm shadow-wkLg overflow-hidden">
        {/* Window chrome */}
        <div className="flex items-center gap-1.5 px-3 py-2 border-b border-wk-soft-grey/60 bg-wk-paper/80">
          <div className="w-2.5 h-2.5 rounded-full bg-wk-rust" />
          <div className="w-2.5 h-2.5 rounded-full bg-wk-gold" />
          <div className="w-2.5 h-2.5 rounded-full bg-wk-green" />
          <span className="ml-2 text-[10px] text-wk-meta-grey font-inter">
            Easel Content Studio
          </span>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="text-[9px] font-inter text-wk-meta-grey px-1.5 py-0.5 rounded-wkSm bg-wk-soft-grey/60">Feed</span>
            <span className="text-[9px] font-inter text-wk-meta-grey px-1.5 py-0.5 rounded-wkSm">Story</span>
            <span className="text-[9px] font-inter text-wk-meta-grey px-1.5 py-0.5 rounded-wkSm">Portrait</span>
          </div>
        </div>

        {/* Editor body — 3 panels */}
        <div className="grid grid-cols-[140px_1fr_160px] h-[320px]">
          {/* LEFT PANEL — Templates */}
          <div className="border-r border-wk-soft-grey/50 bg-wk-paper/50 p-2.5 space-y-2 overflow-hidden">
            <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2">
              Templates
            </div>
            {/* Template 1 — cycles unselected */}
            <div
              className="rounded-wkSm border p-2 transition-all"
              style={{
                animation: 'highlight-cycle 10s ease-in-out infinite',
              }}
            >
              <div className="w-full aspect-[4/3] rounded-wkSm bg-wk-plum mb-1.5 flex items-center justify-center">
                <span className="text-[8px] text-white/60 font-inter">Brand</span>
              </div>
              <div className="h-1.5 w-3/4 rounded-full bg-wk-soft-grey" />
            </div>
            {/* Template 2 — cycles selected with green highlight */}
            <div
              className="rounded-wkSm border p-2"
              style={{
                animation: 'highlight-cycle 10s ease-in-out 3.3s infinite',
              }}
            >
              <div className="w-full aspect-[4/3] rounded-wkSm bg-wk-rust/20 mb-1.5 flex items-center justify-center">
                <span className="text-[8px] text-wk-rust font-inter">Launch</span>
              </div>
              <div className="h-1.5 w-2/3 rounded-full bg-wk-soft-grey" />
            </div>
            {/* Template 3 */}
            <div
              className="rounded-wkSm border p-2"
              style={{
                animation: 'highlight-cycle 10s ease-in-out 6.6s infinite',
              }}
            >
              <div className="w-full aspect-[4/3] rounded-wkSm bg-wk-blue/15 mb-1.5 flex items-center justify-center">
                <span className="text-[8px] text-wk-blue font-inter">Essay</span>
              </div>
              <div className="h-1.5 w-1/2 rounded-full bg-wk-soft-grey" />
            </div>
          </div>

          {/* CENTER PANEL — Canvas */}
          <div className="relative bg-wk-paper p-4 flex items-center justify-center overflow-hidden">
            {/* Dark artist card */}
            <div className="w-full max-w-[220px] rounded-wkLg bg-wk-plum p-4 relative shadow-wkMd" style={{ animation: 'scale-in-out 10s ease-in-out infinite' }}>
              {/* Entity badge */}
              <span
                className="inline-block text-[8px] font-inter font-semibold uppercase tracking-wider text-wk-green mb-2"
                style={{ animation: 'fade-slide-up 10s ease-in-out 0.5s infinite', animationFillMode: 'both' }}
              >
                Brand Profile
              </span>

              {/* Typing headline */}
              <div className="overflow-hidden mb-1.5">
                <h3
                  className="font-garamond text-lg font-semibold text-white leading-tight whitespace-nowrap"
                  style={{ animation: 'typing 10s steps(12, end) infinite' }}
                >
                  Nova Studio
                  <span
                    className="inline-block w-[2px] h-[16px] bg-wk-green ml-0.5 align-middle"
                    style={{ animation: 'blink-cursor 0.8s step-end infinite' }}
                  />
                </h3>
              </div>

              {/* Subtitle fade in */}
              <p
                className="text-[9px] text-white/70 font-inter leading-relaxed"
                style={{ animation: 'fade-slide-up 10s ease-in-out 2s infinite', animationFillMode: 'both' }}
              >
                Redefining modern brand storytelling at scale
              </p>

              {/* CTA button */}
              <div
                className="mt-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-wkSm bg-wk-green/15 border border-wk-green/30"
                style={{ animation: 'fade-slide-up 10s ease-in-out 3s infinite', animationFillMode: 'both' }}
              >
                <span className="text-[8px] font-inter font-medium text-wk-green">Read profile</span>
                <svg className="w-2.5 h-2.5 text-wk-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </div>
            </div>

            {/* Floating selection outline on canvas */}
            <div
              className="absolute inset-6 border-2 border-dashed border-wk-green/30 rounded-wkLg pointer-events-none"
              style={{ animation: 'scale-in-out 10s ease-in-out 0.3s infinite' }}
            />
          </div>

          {/* RIGHT PANEL — AI Strategy */}
          <div className="border-l border-wk-soft-grey/50 bg-white p-2.5 overflow-hidden">
            <div className="text-[9px] font-inter font-semibold text-wk-meta-grey uppercase tracking-wider mb-2">
              AI Strategy
            </div>

            {/* Score ring */}
            <div className="flex items-center gap-2 mb-3">
              <div className="relative w-10 h-10 shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15.9" fill="none" stroke="#eceae6" strokeWidth="3" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.9"
                    fill="none"
                    stroke="#c45d3a"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeDasharray="100"
                    style={{ animation: 'score-fill 10s ease-in-out 2s infinite' }}
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[10px] font-inter font-bold text-wk-ink">87</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[9px] font-inter font-medium text-wk-ink mb-0.5">Tone match</div>
                <div className="h-1 rounded-full bg-wk-soft-grey overflow-hidden">
                  <div
                    className="h-full rounded-full bg-wk-green"
                    style={{ animation: 'progress-bar 10s ease-in-out 2s infinite' }}
                  />
                </div>
              </div>
            </div>

            {/* Suggestion chips */}
            <div className="space-y-1.5 mb-3">
              <div
                className="text-[8px] font-inter text-wk-meta-grey leading-tight px-1.5 py-1 rounded-wkSm bg-wk-paper border border-wk-soft-grey"
                style={{ animation: 'fade-slide-up 10s ease-in-out 4s infinite', animationFillMode: 'both' }}
              >
                <span className="text-wk-green font-medium">Try:</span> "Brand storytelling that hits differently"
              </div>
              <div
                className="text-[8px] font-inter text-wk-meta-grey leading-tight px-1.5 py-1 rounded-wkSm bg-wk-paper border border-wk-soft-grey"
                style={{ animation: 'fade-slide-up 10s ease-in-out 4.4s infinite', animationFillMode: 'both' }}
              >
                <span className="text-wk-green font-medium">Try:</span> " softer, more editorial tone"
              </div>
            </div>

            {/* Rewrite button */}
            <button
              className="w-full text-[8px] font-inter font-medium text-white bg-wk-ink rounded-wkSm py-1.5 hover:bg-wk-soft-black transition-colors"
              style={{ animation: 'fade-slide-up 10s ease-in-out 4.8s infinite', animationFillMode: 'both' }}
            >
              Rewrite with AI
            </button>

            {/* Metadata toggles */}
            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-wk-meta-grey">Length</span>
                <span className="text-[8px] font-inter text-wk-green font-medium">Optimal</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-wk-meta-grey">Hashtags</span>
                <span className="text-[8px] font-inter text-wk-green font-medium">3 found</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-inter text-wk-meta-grey">Engagement</span>
                <span className="text-[8px] font-inter text-wk-green font-medium">High</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="flex items-center justify-between px-3 py-2 border-t border-wk-soft-grey/60 bg-wk-paper/80">
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-inter text-wk-meta-grey">Auto-save</span>
            <span className="w-1.5 h-1.5 rounded-full bg-wk-green" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-inter text-wk-meta-grey">v7</span>
            <button className="text-[9px] font-inter font-medium text-wk-ink bg-white border border-wk-soft-grey rounded-wkSm px-2 py-0.5">
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Floating toast notification — top right, outside window */}
      <div
        className="absolute -top-2 -right-3 bg-white rounded-wkLg border border-wk-soft-grey shadow-wkSm px-3 py-2 flex items-center gap-2 z-10 max-w-[180px]"
        style={{ animation: 'toast-in 10s ease-in-out 5s infinite' }}
      >
        <div className="w-5 h-5 rounded-full bg-wk-green/10 flex items-center justify-center shrink-0">
          <svg className="w-3 h-3 text-wk-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        </div>
        <div>
          <span className="text-[9px] font-inter font-medium text-wk-ink block leading-tight">New comment</span>
          <span className="text-[8px] font-inter text-wk-meta-grey leading-tight">on Summer Campaign</span>
        </div>
      </div>

      {/* Floating approval badge — bottom left, outside window */}
      <div
        className="absolute -bottom-2 -left-4 bg-white rounded-wkLg border border-wk-soft-grey shadow-wkSm px-3 py-2 flex items-center gap-2 z-10"
        style={{ animation: 'pulse-badge 10s ease-in-out 6s infinite' }}
      >
        <div className="w-5 h-5 rounded-full bg-wk-green/10 flex items-center justify-center shrink-0">
          <svg className="w-3 h-3 text-wk-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <span className="text-[9px] font-inter text-wk-ink font-medium whitespace-nowrap">3 Approvals Ready</span>
      </div>

      {/* Floating share indicator — bottom right */}
      <div
        className="absolute -bottom-3 right-8 bg-wk-ink text-white rounded-wkLg shadow-wkSm px-2.5 py-1.5 flex items-center gap-1.5 z-10"
        style={{ animation: 'fade-slide-up 10s ease-in-out 7s infinite', animationFillMode: 'both' }}
      >
        <svg className="w-3 h-3 text-wk-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
        <span className="text-[8px] font-inter font-medium whitespace-nowrap">Share for review</span>
      </div>
    </div>
  );
}