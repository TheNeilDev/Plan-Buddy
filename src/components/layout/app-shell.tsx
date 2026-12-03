"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Menu, Sparkles, LogOut, ChevronLeft, ChevronRight } from "lucide-react";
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
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-zinc-800 text-zinc-50 shadow-sm"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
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
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-zinc-800/80 bg-zinc-950/95 transition-all duration-200 shrink-0",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div className="h-14 flex items-center justify-between px-3 border-b border-zinc-800/80">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden">
            <div className="h-8 w-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4 text-zinc-100" />
            </div>
            {!collapsed && (
              <div className="leading-tight truncate">
                <p className="text-sm font-semibold text-zinc-100">PlanBuddy</p>
                <p className="text-[11px] text-zinc-500">Life OS</p>
              </div>
            )}
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-zinc-400 hover:text-zinc-100"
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

        <div className="border-t border-zinc-800/80 p-3">
          <div className="flex items-center gap-2.5">
            <Avatar className="h-8 w-8 border border-zinc-800 shrink-0">
              <AvatarFallback className="bg-zinc-900 text-xs text-zinc-200">
                {initials}
              </AvatarFallback>
            </Avatar>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-zinc-100 truncate">
                  {user.name ?? "Life OS User"}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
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
        <header className="sticky top-0 z-30 h-14 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden border-zinc-800 bg-zinc-900 shrink-0"
                  aria-label="Open navigation menu"
                >
                  <Menu className="h-4 w-4" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="w-64 p-0 border-zinc-800 bg-zinc-950 text-zinc-100"
              >
                <div className="h-14 flex items-center gap-2.5 px-4 border-b border-zinc-800">
                  <Sparkles className="h-4 w-4 text-zinc-100" />
                  <span className="text-sm font-semibold">PlanBuddy Life OS</span>
                </div>
                {renderNavLinks(true)}
              </SheetContent>
            </Sheet>

            <CommandBar onOpenQuickCreate={openQuickCreateWithTab} />
          </div>

          <div className="flex items-center gap-2 shrink-0">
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
                  className="h-9 px-2 gap-2 hover:bg-zinc-900"
                >
                  <Avatar className="h-7 w-7 border border-zinc-800">
                    <AvatarFallback className="bg-zinc-900 text-xs text-zinc-200">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-56 border-zinc-800 bg-zinc-950 text-zinc-100"
              >
                <DropdownMenuLabel>
                  <p className="text-sm font-medium">{user.name ?? "Account"}</p>
                  <p className="text-xs font-normal text-zinc-400 truncate">
                    {user.email}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator className="bg-zinc-800" />
                <DropdownMenuItem
                  className="text-red-400 focus:text-red-300 cursor-pointer"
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
