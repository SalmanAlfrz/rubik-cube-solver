import type { ComponentProps } from "react";
import Link from "next/link";

/** A message in which the part between <a> and </a> is a link. */
export function LinkText({
  text,
  href,
}: {
  text: string;
  href: ComponentProps<typeof Link>["href"];
}) {
  const [before, label, after] = text.split(/<\/?a>/);
  return (
    <>
      {before}
      <Link href={href}>{label}</Link>
      {after}
    </>
  );
}
