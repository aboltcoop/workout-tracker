"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dumbbell, History, LayoutGrid, TrendingUp } from "lucide-react";

const navItems = [
  { href: "/today", label: "Today", icon: Dumbbell },
  { href: "/history", label: "History", icon: History },
  { href: "/programs", label: "Programs", icon: LayoutGrid },
  { href: "/progress", label: "Progress", icon: TrendingUp },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-zinc-900 border-t border-zinc-800 safe-bottom">
      <div className="max-w-xl mx-auto flex items-stretch">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors min-h-[60px] ${
                active
                  ? "text-orange-500"
                  : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
              <span className={`text-[10px] font-medium tracking-wide ${active ? "text-orange-500" : ""}`}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
