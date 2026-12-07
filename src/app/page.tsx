// Temporary brand-token preview. Replaced by the real home page once assets are in.
const swatches = [
  { name: "Rice", hex: "#F4EFE6", cls: "bg-rice border border-ink/10", text: "text-ink" },
  { name: "Matcha", hex: "#4F5D2F", cls: "bg-matcha", text: "text-rice" },
  { name: "Persimmon", hex: "#D9622B", cls: "bg-persimmon", text: "text-rice" },
  { name: "Ink", hex: "#1A1A17", cls: "bg-ink", text: "text-rice" },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-16 px-6 py-24">
      <div className="space-y-6">
        <p className="text-xs uppercase tracking-[0.3em] text-stone">
          Uji, Kyoto · Est. 2026
        </p>
        <h1 className="font-serif text-6xl leading-[0.95] text-matcha md:text-8xl">
          The quiet ritual
          <br />
          <em className="text-persimmon">of first harvest.</em>
        </h1>
        <p className="max-w-md text-stone">
          Shade-grown, stone-milled ceremonial matcha. Brand system preview —
          the full store is built once the assets are ready.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {swatches.map((s) => (
          <div
            key={s.name}
            className={`flex aspect-[3/4] flex-col justify-end rounded-sm p-4 ${s.cls} ${s.text}`}
          >
            <span className="font-serif text-2xl">{s.name}</span>
            <span className="text-xs tracking-widest opacity-70">{s.hex}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
