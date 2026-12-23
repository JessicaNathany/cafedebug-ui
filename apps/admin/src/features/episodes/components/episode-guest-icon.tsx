const sizes = {
  15: "!text-[15px]",
  16: "!text-base",
  20: "!text-[20px]"
};

export function EpisodeGuestIcon({ name, size = 16, className = "" }: {
  name: string;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`material-symbols-outlined shrink-0 !leading-none [font-variation-settings:'FILL'_0,'wght'_400,'GRAD'_0,'opsz'_24] ${sizes[size]} ${className}`}
    >
      {name}
    </span>
  );
}
