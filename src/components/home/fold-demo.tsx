"use client";

import { useState } from "react";
import { CubeStage, FoldToggle } from "@/components/cube";

export function FoldDemo({ state }: { state: string }) {
  const [unfolded, setUnfolded] = useState(false);
  return (
    <div className="device">
      <CubeStage
        size={3}
        state={state}
        unfolded={unfolded}
        style={{ height: 420 }}
        label="Kubus yang bisa dibentangkan menjadi jaring-jaring enam sisi"
      />
      <FoldToggle unfolded={unfolded} onChange={setUnfolded} />
    </div>
  );
}
