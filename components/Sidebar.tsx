"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  ChartBarSquareIcon,
  Cog6ToothIcon,
  PlayCircleIcon,
  FunnelIcon,
  AdjustmentsHorizontalIcon,
  LightBulbIcon
} from "@heroicons/react/24/outline";

export default function Sidebar() {
  const pathname = usePathname();

  const nav = [
    { name: "Chart", href: "/chart", icon: ChartBarSquareIcon },
    { name: "Optimizer", href: "/optimizer", icon: AdjustmentsHorizontalIcon },
    { name: "Strategies", href: "/strategy", icon: LightBulbIcon },
    { name: "Screener", href: "/screener", icon: FunnelIcon },
    { name: "Live Trading", href: "/live", icon: PlayCircleIcon },
    { name: "Settings", href: "/settings", icon: Cog6ToothIcon },
  ];

  return (
    <div className="w-64 bg-[#111] border-r border-gray-800 p-4 flex flex-col">
      <h1 className="text-xl font-bold mb-6 tracking-wide">UFT Panel</h1>

      <nav className="space-y-2 flex-1">
        {nav.map((item) => {
          const active = pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-2 rounded-md 
              ${active ? "bg-yellow-500 text-black font-bold" : "hover:bg-gray-800"}`}
            >
              <Icon className="w-5 h-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
