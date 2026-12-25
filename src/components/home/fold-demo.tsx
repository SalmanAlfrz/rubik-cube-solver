"use client";

import { useState } from "react";
import { CubeStage, FoldToggle } from "@/components/cube";
import { useText } from "@/i18n/client";

export function FoldDemo({ state }: { state: string }) {
  const [unfolded, setUnfolded] = useState(false);
  return (
    <div className="device">
      <CubeStage
        size={3}
        state={state}
        unfolded={unfolded}
        style={{ height: 420 }}
        label={useText().m.home.foldDemo}
      />
      <FoldToggle unfolded={unfolded} onChange={setUnfolded} />
    </div>
  );
}
