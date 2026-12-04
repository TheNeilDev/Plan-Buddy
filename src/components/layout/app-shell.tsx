"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Menu, LogOut, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/navigation";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { CommandBar } from "./command-bar";
import { QuickCreateModal, type QuickCreateTab } from "./quick-create-modal";
import { NotificationBell } from "./notification-bell";
import { ThemeToggle } from "@/components/theme-toggle";

interface AppShellProps {
  user: {
    name?: string | null;
    email?: string | null;
  };
  children: ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [quickCreateTab, setQuickCreateTab] = useState<QuickCreateTab>("task");

  const initials = (user.name ?? user.email ?? "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  function openQuickCreateWithTab(tab: QuickCreateTab) {
    setQuickCreateTab(tab);
    setQuickCreateOpen(true);
  }

  function renderNavLinks(isMobile = false) {
    return (
      <nav className="flex-1 space-y-1 px-2.5 py-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.title : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? cn(item.activeBg, "shadow-2xs")
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", item.iconColor)} />
              {(!collapsed || isMobile) && (
                <span className="truncate">{item.title}</span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-200 shrink-0",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div className="h-14 flex items-center justify-between px-3 border-b border-border">
          <Link href="/" className="overflow-hidden">
            <BrandLogo variant="sidebar" collapsed={collapsed} />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-border p-3 bg-slate-50/60 dark:bg-slate-900/40">
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8 border border-sky-200 dark:border-sky-800 shrink-0">
              <AvatarFallback className="bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
                {initials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.name ?? "Life OS User"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user.email}
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-30 h-14 border-b border-border bg-card/90 backdrop-blur px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden border-border bg-card text-foreground shrink-0"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 p-0 border-border bg-sidebar text-sidebar-foreground"
              >
                <div className="h-14 flex items-center px-4 border-b border-border">
                  <BrandLogo variant="sidebar" />
                </div>
                {renderNavLinks(true)}
              </SheetContent>
            </Sheet>

            <CommandBar onOpenQuickCreate={openQuickCreateWithTab} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle />
            <QuickCreateModal
              open={quickCreateOpen}
              onOpenChange={setQuickCreateOpen}
              tab={quickCreateTab}
              onTabChange={setQuickCreateTab}
            />
            <NotificationBell />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-9 px-2 gap-2 hover:bg-muted"
                >
                  <Avatar className="h-7 w-7 border border-sky-200 dark:border-sky-800">
                    <AvatarFallback className="bg-gradient-to-br from-sky-500 to-blue-600 text-xs font-semibold text-white">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 border-border bg-popover text-popover-foreground shadow-md"
              >
                <DropdownMenuLabel>
                  <p className="text-sm font-medium text-foreground">{user.name ?? "Account"}</p>
                  <p className="text-xs font-normal text-muted-foreground truncate">
                    {user.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-border" />
                <DropdownMenuItem
                  className="text-rose-600 dark:text-rose-400 focus:text-rose-700 focus:bg-rose-50 dark:focus:bg-rose-500/10 dark:focus:text-rose-300 cursor-pointer"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
