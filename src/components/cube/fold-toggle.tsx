"use client";

export function FoldToggle({
  unfolded,
  onChange,
}: {
  unfolded: boolean;
  onChange: (unfolded: boolean) => void;
}) {
  return (
    <div className="line">
      <div className="segmented" role="group" aria-label="Bentuk">
        <button
          type="button"
          aria-pressed={!unfolded}
          onClick={() => onChange(false)}
        >
          Kubus
        </button>
        <button
          type="button"
          aria-pressed={unfolded}
          onClick={() => onChange(true)}
        >
          Bentangkan enam sisi
        </button>
      </div>
    </div>
  );
}
