"use client";

// import { UserMenu } from "@/components/auth/user-menu";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Clock,
  LayoutDashboard,
  Menu,
  Package,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ThemeToggle } from "@/components/theme-toggle";

const navItems = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard },
  { title: "Customers", href: "/customers", icon: Users },
  { title: "Subscriptions", href: "/subscriptions", icon: Package },
  { title: "Expirations", href: "/expirations?window=7", icon: Clock },
  { title: "Promotions", href: "/promotions", icon: Tag },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <>
      <div className="flex h-12 items-center gap-2 px-4">
        <div className="bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md">
          <Building2 className="size-3.5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">CSP Portal</p>
          <p className="text-muted-foreground truncate text-[10px]">
            Partner Center
          </p>
        </div>
      </div>

      <Separator />

      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href.startsWith("/expirations")
                  ? pathname.startsWith("/expirations")
                  : pathname.startsWith(item.href.split("?")[0]);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium transition-colors",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60"
                )}
              >
                <item.icon className="size-4 shrink-0" />
                {item.title}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      <Separator />

      <div className="px-4 py-4 text-center">
        <p className="text-muted-foreground text-[11px] font-medium tracking-wide">
          Version 1.0
        </p>
      </div>
    </>
  );

  return (
    <>
      <aside className="bg-sidebar border-sidebar-border hidden h-full w-52 shrink-0 border-r md:flex md:flex-col">
        {sidebarContent}
      </aside>

      <div className="border-border flex h-12 w-full shrink-0 items-center justify-between border-b px-4 md:hidden">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg">
            <Building2 className="size-4" />
          </div>
          <span className="text-sm font-semibold">CSP Portal</span>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {/* <UserMenu /> */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu overlay"
          />
          <aside className="bg-sidebar border-sidebar-border absolute inset-y-0 left-0 flex w-72 flex-col border-r shadow-xl">
            <div className="flex justify-end p-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
              >
                <X className="size-5" />
              </Button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
