import { getText } from "@/i18n/server";

export default async function Loading() {
  return (
    <div role="status" className="wrap dim py-16">
      {(await getText()).m.site.loading}
    </div>
  );
}
