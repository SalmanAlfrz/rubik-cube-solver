"use client";

import { useText } from "@/i18n/client";

export function FoldToggle({
  unfolded,
  onChange,
}: {
  unfolded: boolean;
  onChange: (unfolded: boolean) => void;
}) {
  const text = useText().m.cube;
  return (
    <div className="line">
      <div className="segmented" role="group" aria-label={text.shape}>
        <button
          type="button"
          aria-pressed={!unfolded}
          onClick={() => onChange(false)}
        >
          {text.solid}
        </button>
        <button
          type="button"
          aria-pressed={unfolded}
          onClick={() => onChange(true)}
        >
          {text.unfold}
        </button>
      </div>
    </div>
  );
}
