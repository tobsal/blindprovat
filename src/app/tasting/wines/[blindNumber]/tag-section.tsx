import { CheckIcon } from "./check-icon";

type TagGroup<Tag extends string> = {
  // null när delen bara har en grupp och inte behöver någon underrubrik.
  heading: string | null;
  tags: readonly Tag[];
};

type Props<Tag extends string> = {
  // Fältets namn i formuläret, används också för id:n.
  name: string;
  heading: string;
  hint: string;
  groups: readonly TagGroup<Tag>[];
  labels: Record<Tag, string>;
  selected: readonly Tag[];
  onChange: (selected: Tag[]) => void;
  maxSelected?: number;
  error?: string;
};

function describeCount(count: number): string {
  if (count === 0) return "Inget valt";
  return count === 1 ? "1 vald" : `${count} valda`;
}

function ChevronIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// En hopfällbar del med taggar att välja bland. De dolda fälten och felet
// ligger utanför det hopfällda, så att valen skickas och felet syns även när
// delen är stängd.
export function TagSection<Tag extends string>({
  name,
  heading,
  hint,
  groups,
  labels,
  selected,
  onChange,
  maxSelected = Infinity,
  error,
}: Props<Tag>) {
  const headingId = `${name}-heading`;
  const hintId = `${name}-hint`;
  const errorId = `${name}-error`;
  const limitReached = selected.length >= maxSelected;

  function toggle(tag: Tag) {
    onChange(
      selected.includes(tag)
        ? selected.filter((t) => t !== tag)
        : [...selected, tag],
    );
  }

  return (
    <div
      role="group"
      aria-labelledby={headingId}
      aria-describedby={error ? `${hintId} ${errorId}` : hintId}
      className="flex flex-col gap-2"
    >
      {selected.map((tag) => (
        <input key={tag} type="hidden" name={name} value={tag} />
      ))}
      <details className="group rounded-lg border border-outline">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 rounded-lg px-4 py-2 hover:bg-surface-high active:bg-surface-highest [&::-webkit-details-marker]:hidden">
          <h2 id={headingId} className="grow font-medium">
            {heading}
          </h2>
          <span className="shrink-0 text-sm text-on-surface-variant">
            {describeCount(selected.length)}
          </span>
          <ChevronIcon />
        </summary>
        <div className="flex flex-col gap-4 px-4 pt-2 pb-4">
          <p id={hintId} className="text-sm text-on-surface-variant">
            {hint}
            {limitReached && " Du har valt så många du kan."}
          </p>
          {groups.map((group, index) => {
            const groupHeadingId = `${name}-group-${index}-heading`;
            return (
              <div
                key={groupHeadingId}
                role={group.heading ? "group" : undefined}
                aria-labelledby={group.heading ? groupHeadingId : undefined}
                className="flex flex-col gap-2"
              >
                {group.heading && (
                  <h3 id={groupHeadingId} className="text-sm font-medium">
                    {group.heading}
                  </h3>
                )}
                <div className="flex flex-wrap gap-2">
                  {group.tags.map((tag) => {
                    const isSelected = selected.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={!isSelected && limitReached}
                        onClick={() => toggle(tag)}
                        className={`flex min-h-11 items-center gap-2 rounded-lg border px-4 font-medium transition-colors disabled:opacity-50 motion-reduce:transition-none ${
                          isSelected
                            ? "border-primary bg-primary text-on-primary hover:not-disabled:bg-primary-hover active:not-disabled:bg-primary-pressed"
                            : "border-outline text-on-surface-variant hover:not-disabled:bg-surface-high active:not-disabled:bg-surface-highest"
                        }`}
                      >
                        {isSelected && <CheckIcon />}
                        {labels[tag]}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </details>
      {error && (
        <p id={errorId} className="text-error">
          <strong>Fel:</strong> {error}
        </p>
      )}
    </div>
  );
}
