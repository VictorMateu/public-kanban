export function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/25 bg-surface shadow-panel px-6 py-12 text-center sm:px-12 sm:py-16">
      <span aria-hidden="true" className="garden-robin" />
      <h3 className="text-2xl font-semibold">{title}</h3>
      <p className="mx-auto mt-3 max-w-lg leading-relaxed text-foreground/80">{description}</p>
    </div>
  );
}
