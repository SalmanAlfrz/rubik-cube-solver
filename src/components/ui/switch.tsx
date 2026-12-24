"use client";

import * as React from "react";
import { cn } from "cn";
import { Switch as SwitchPrimitive } from "radix-ui";

export function Switch({
  className,
  ...props
}: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "inline-flex h-[30px] w-[52px] shrink-0 items-center rounded-[9px] border-[3px] border-black bg-white p-[3px] disabled:opacity-50 data-[state=checked]:bg-black",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="block size-[18px] rounded-[4px] bg-black transition-transform data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-white" />
    </SwitchPrimitive.Root>
  );
}
