import Link from "next/link";
import { AccountMenu } from "@/components/account-menu";
import { LanguageMenu } from "@/components/language-menu";
import { SiteNav } from "@/components/site-nav";
import { siteConfig } from "@/config/site";
import { getText } from "@/i18n/server";
import { getSession, hasPermission } from "@/lib/session";

export async function SiteHeader() {
  const [session, { m }] = await Promise.all([getSession(), getText()]);
  const canManage = session
    ? await hasPermission(session.user.id, { lessons: ["manage"] })
    : false;
  return (
    <header className="site-header">
      <div className="wrap">
        <Link className="brand" href="/">
          <svg viewBox="0 0 34 34" aria-hidden="true">
            <path d="M17 1 32 9v16l-15 8L2 25V9z" />
            <path
              d="m17 4.500 10.500 5.600L17 15.700 6.500 10.100z"
              fill="#fff"
            />
            <path
              d="M4.500 12.300 15.600 18.200v11.600L4.500 23.900z"
              fill="#009B48"
            />
            <path
              d="M29.500 12.300 18.400 18.200v11.600l11.100-5.900z"
              fill="#B71234"
            />
          </svg>
          {siteConfig.name}
        </Link>
        <SiteNav />
        <div className="account">
          <LanguageMenu />
          {canManage && <Link href="/kelola/materi">{m.nav.manage}</Link>}
          {session ? (
            <AccountMenu name={session.user.name} />
          ) : (
            <Link href="/masuk">{m.account.signIn}</Link>
          )}
        </div>
      </div>
    </header>
  );
}
