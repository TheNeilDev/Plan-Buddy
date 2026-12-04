import Image from "next/image";
import planbuddyIcon from "@/assets/planbuddy-icon.png";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "full" | "sidebar" | "icon";
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = "full",
  collapsed = false,
  className,
}: BrandLogoProps) {
  if (variant === "icon") {
    return (
      <Image
        src={planbuddyIcon}
        alt="PlanBuddy"
        className={cn("h-8 w-8 object-contain", className)}
        priority
      />
    );
  }

  if (variant === "sidebar") {
    return (
      <div className={cn("flex items-center gap-2.5 overflow-hidden", className)}>
        <div className="h-9 w-9 flex items-center justify-center shrink-0">
          <Image
            src={planbuddyIcon}
            alt="PlanBuddy"
            className="h-9 w-9 object-contain"
            priority
          />
        </div>
        {!collapsed && (
          <div className="leading-tight truncate">
            <p className="text-sm font-bold tracking-tight">
              <span className="text-[#2573B8] dark:text-sky-400">Plan</span>
              <span className="text-[#E07B24] dark:text-orange-400">Buddy</span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Portable Companion
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col items-center text-center", className)}>
      <Image
        src={planbuddyIcon}
        alt="PlanBuddy — Your Portable Planning Companion."
        className="h-24 w-24 object-contain drop-shadow-xs"
        priority
      />
      <div className="mt-2 leading-none">
        <span className="text-3xl font-extrabold tracking-tight">
          <span className="text-[#2573B8] dark:text-sky-400">Plan</span>
          <span className="text-[#E07B24] dark:text-orange-400">Buddy</span>
        </span>
      </div>
      <p className="mt-1.5 text-[11px] font-semibold tracking-[0.14em] uppercase text-slate-600 dark:text-slate-300">
        YOUR PORTABLE PLANNING COMPANION.
      </p>
    </div>
  );
}
