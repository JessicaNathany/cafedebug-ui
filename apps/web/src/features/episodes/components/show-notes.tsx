export function ShowNotes({ sanitizedHtml }: { sanitizedHtml: string }) {
  return (
    <section aria-labelledby="episode-show-notes-title" className="grid min-w-0 grid-cols-1 gap-4" id="show-notes">
      <h2 className="font-primary text-2xl font-bold leading-tight text-foreground" id="episode-show-notes-title">Sobre este episódio</h2>
      <div className="prose break-words font-secondary text-base text-muted-foreground" dangerouslySetInnerHTML={{ __html: sanitizedHtml }} />
    </section>
  );
}
