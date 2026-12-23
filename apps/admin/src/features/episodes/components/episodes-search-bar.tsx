import { useId, useRef } from "react";

type EpisodesSearchBarProps = {
  guestPrefix: string;
  value: string;
  onChange: (value: string) => void;
};

export function EpisodesSearchBar({ guestPrefix, value, onChange }: EpisodesSearchBarProps) {
  const prefixId = useId();
  const input = useRef<HTMLInputElement>(null);

  function clear() {
    onChange("");
    input.current?.focus();
  }

  return (
    <div className="flex h-12 w-full items-center overflow-hidden rounded-lg border border-outline-variant/60 bg-surface-container-lowest px-4 shadow-ambient transition-shadow duration-200 focus-within:border-primary focus-within:ring-[3px] focus-within:ring-focus-ring">
      <span
        aria-hidden="true"
        className="material-symbols-outlined mr-3 shrink-0 text-on-surface-variant"
      >
        search
      </span>
      {guestPrefix ? (
        <span id={prefixId} className="mr-3 max-w-[40%] truncate text-on-surface-variant" title={guestPrefix}>
          {guestPrefix}
        </span>
      ) : null}
      <input
        aria-describedby={guestPrefix ? prefixId : undefined}
        aria-label="Search episodes"
        className="h-full min-w-0 flex-1 bg-transparent font-body text-base text-on-surface outline-none placeholder:text-on-surface-variant focus:ring-0 [&::-webkit-search-cancel-button]:hidden"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value && !event.nativeEvent.isComposing) {
            event.preventDefault();
            clear();
          }
        }}
        placeholder="Search episodes by title, guest, or keyword..."
        ref={input}
        type="search"
        value={value}
      />
      {value ? (
        <button
          aria-label="Clear episode search"
          className="ml-2 inline-flex size-8 shrink-0 items-center justify-center rounded-md text-on-surface hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          onClick={clear}
          type="button"
        >
          <span aria-hidden="true" className="material-symbols-outlined !text-[18px]">close</span>
        </button>
      ) : null}
    </div>
  );
}
