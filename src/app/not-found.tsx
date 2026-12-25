import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getText } from "@/i18n/server";

export default async function NotFound() {
  const { site } = (await getText()).m;
  return (
    <div className="wrap">
      <div className="empty mt-8">
        <h1>{site.notFoundTitle}</h1>
        <p>{site.notFoundText}</p>
        <Button asChild>
          <Link href="/">{site.toHome}</Link>
        </Button>
      </div>
    </div>
  );
}
