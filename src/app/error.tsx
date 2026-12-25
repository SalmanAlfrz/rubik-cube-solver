"use client";

import { Button } from "@/components/ui/button";
import { useText } from "@/i18n/client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const { site } = useText().m;
  return (
    <div className="wrap">
      <div className="empty mt-8">
        <h1>{site.errorTitle}</h1>
        <p>{site.errorText}</p>
        <Button onClick={reset}>{site.reload}</Button>
      </div>
    </div>
  );
}
