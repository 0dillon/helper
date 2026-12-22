"use client";
import { HandCoins, Layers, MessageCircle, ReceiptText, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/discover", label: "Discover", Icon: Layers },
  { href: "/requests", label: "Requests", Icon: ReceiptText },
  { href: "/giving", label: "Giving", Icon: HandCoins },
  { href: "/chats", label: "Chats", Icon: MessageCircle },
  { href: "/account", label: "Account", Icon: UserRound },
];

export function Nav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-(--z-sticky-nav) border-t border-rule bg-paper pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent sm:pb-0">
      <ul className="m-0 grid list-none grid-cols-5 p-0 sm:flex sm:gap-1">
        {LINKS.map(({ href, label, Icon }) => {
          const current = path === href || path.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`relative grid min-h-14 place-items-center content-center gap-0.5 text-xs no-underline sm:flex sm:min-h-11 sm:items-center sm:gap-2 sm:rounded-card sm:px-3 sm:text-sm ${current ? "font-medium text-ink sm:bg-paper-3" : "text-muted hover:text-ink"}`}
              >
                <Icon size={20} strokeWidth={current ? 2.25 : 1.75} aria-hidden />
                {label}
                {href === "/chats" && unread > 0 && (
                  <span className="fig absolute top-1 right-[22%] rounded-pill bg-ink px-1.5 text-xs text-paper sm:static">
                    {unread}
                    <span className="visually-hidden"> unread</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
