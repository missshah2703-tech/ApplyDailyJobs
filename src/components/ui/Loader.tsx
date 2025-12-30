const Loader = () => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020617]">
      {/* ApplyDailyJobs AI circular loader (Dribbble-inspired) */}
      <div className="relative h-32 w-32">
        {/* Outer soft glow ring */}
        <div className="absolute inset-0 rounded-full border border-cyan-400/25 shadow-[0_0_40px_rgba(56,189,248,0.6)]" />

        {/* Primary orbit ring - brand primary (cyan) */}
        <div className="absolute inset-[2px] rounded-full border-t-2 border-[hsl(189,100%,50%)]/80 animate-ai-orbit-slow" />

        {/* Secondary orbit ring - brand secondary (violet) */}
        <div className="absolute inset-4 rounded-full border-b-2 border-[hsl(258,90%,66%)]/85 animate-ai-orbit-fast" />

        {/* Inner core glow with brand gradient */}
        <div className="absolute inset-[18px] rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(56,189,248,0.9),rgba(76,29,149,0.25))] shadow-[0_0_28px_rgba(56,189,248,0.85)]" />

        {/* Center logo */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-black/80 shadow-[0_0_20px_rgba(56,189,248,0.95)] border border-cyan-400/50 overflow-hidden">
            <img
              src="/ApplyDailyJobs--Logo.png"
              alt="ApplyDailyJobs.com logo"
              className="h-14 w-14 object-contain"
            />
          </div>
        </div>

        {/* Orbiting light dot */}
        <div className="absolute inset-0 animate-ai-orbit-dot">
          <div className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(56,189,248,1)]" />
        </div>

        {/* Inner pulsing ring */}
        <div className="absolute inset-[22px] rounded-full border border-cyan-300/45 animate-ai-pulse-inner" />
      </div>
    </div>
  );
};

export default Loader;
