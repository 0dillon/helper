"use client";
import { HandCoins, Layers, MessageCircle, ReceiptText, UserRound } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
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
  const still = useReducedMotion();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-(--z-sticky-nav) bg-ink px-1.5 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] text-paper sm:static sm:rounded-[16px] sm:p-1.5">
      <ul className="m-0 grid list-none grid-cols-5 p-0 sm:flex">
        {LINKS.map(({ href, label, Icon }) => {
          const current = path === href || path.startsWith(`${href}/`);
          return (
            <li key={href} className="relative isolate">
              {current && (
                <motion.span
                  layoutId="nav-marker"
                  layoutDependency={path}
                  aria-hidden
                  className="absolute inset-0 -z-10 rounded-[11px] bg-danfo"
                  transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`group relative grid min-h-13 place-items-center content-center gap-0.5 rounded-[11px] text-xs font-medium no-underline transition-colors duration-200 sm:flex sm:min-h-11 sm:gap-2 sm:px-3 sm:text-sm ${current ? "text-ink" : "text-paper hover:text-danfo"}`}
              >
                <Icon size={20} aria-hidden className={`transition-transform duration-300 ease-(--spring) group-active:scale-75 ${current ? "" : "group-hover:-translate-y-0.5 group-hover:-rotate-8"}`} />
                {label}
                {href === "/chats" && unread > 0 && (
                  <span className={`fig bubble-in absolute top-0.5 right-[18%] rounded-pill px-1.5 text-xs sm:static ${current ? "bg-ink text-paper" : "bg-danfo text-ink"}`}>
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
