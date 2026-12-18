"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignedIn, UserButton } from "@clerk/nextjs";
import { NotificationBell } from "./NotificationBell";
import { useUserRole } from "@/hooks/useUserRole";
import {
  Terminal,
  Sparkles,
  Workflow,
  Calendar,
  LayoutDashboard,
  ShieldCheck,
  User,
  Video,
  Menu,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

export default function Navbar() {
  const pathname = usePathname();
  const { isInterviewer, isMounted, switchRole } = useUserRole();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isCompactStudio =
    pathname.startsWith("/meeting") ||
    pathname.startsWith("/mock-interview") ||
    pathname.startsWith("/system-design");

  if (isCompactStudio) {
    if (!pathname.startsWith("/meeting")) {
      return null;
    }

    return (
      <header className="sticky top-0 z-50 w-full bg-[#09090b]/90 backdrop-blur-md px-4 h-[52px] flex items-center justify-between border-b border-white/[0.08]">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-950 flex items-center justify-center">
            <Terminal className="w-4 h-4 stroke-[2.25]" />
          </div>
          <span className="font-mono font-bold text-sm text-zinc-100">
            codeview<span className="text-emerald-400">_</span>
          </span>
        </Link>

        <div className="flex items-center gap-2.5 font-mono">
          {isMounted && (
            <span
              className={`px-2.5 py-0.5 rounded-md text-[10px] font-semibold border ${
                isInterviewer
                  ? "bg-white/[0.04] text-zinc-200 border-white/15"
                  : "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
              }`}
            >
              {isInterviewer ? "interviewer" : "candidate"}
            </span>
          )}
          <UserButton
            appearance={{
              elements: {
                avatarBox: "w-7 h-7 ring-1 ring-white/15",
              },
            }}
          />
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#09090b]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Monospace Brand Identity matching Landing */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-950 flex items-center justify-center">
            <Terminal className="w-4 h-4 stroke-[2.25]" />
          </div>
          <span className="font-mono font-bold text-sm tracking-tight text-zinc-100">
            codeview<span className="text-emerald-400">_</span>
          </span>
          <span className="hidden lg:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded border border-white/10 text-zinc-400 bg-white/[0.02]">
            workspace
          </span>
        </Link>

        {/* Desktop Monospace Nav Links */}
        <nav className="hidden md:flex items-center gap-1 font-mono text-xs">
          {[
            { href: "/", label: "home", active: pathname === "/" },
            {
              href: "/mock-interview",
              label: "aura_mock",
              active: pathname === "/mock-interview",
              icon: Sparkles,
            },
            {
              href: "/system-design",
              label: "architecture",
              active: pathname === "/system-design",
              icon: Workflow,
            },
            {
              href: "/schedule",
              label: "schedule",
              active: pathname === "/schedule",
              icon: Calendar,
            },
            {
              href: "/recordings",
              label: "recordings",
              active: pathname === "/recordings",
              icon: Video,
            },
            ...(isMounted && isInterviewer
              ? [
                  {
                    href: "/dashboard",
                    label: "dashboard",
                    active: pathname.startsWith("/dashboard"),
                    icon: LayoutDashboard,
                  },
                ]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 ${
                  item.active
                    ? "bg-zinc-100 text-zinc-950 font-semibold"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <SignedIn>
          <div className="flex items-center gap-2">
            {isMounted && (
              <button
                onClick={() => switchRole(isInterviewer ? "candidate" : "interviewer")}
                title={`Active Role: ${isInterviewer ? "Interviewer" : "Candidate"} — Click to switch role`}
                aria-label={`Switch role (currently ${isInterviewer ? "Interviewer" : "Candidate"})`}
                className={`px-2.5 py-1 rounded-md font-mono text-[11px] font-medium flex items-center gap-1.5 border cursor-pointer transition-colors ${
                  isInterviewer
                    ? "bg-white/[0.04] border-white/15 text-zinc-200 hover:border-white/30"
                    : "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:border-emerald-400/50"
                }`}
              >
                {isInterviewer ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-zinc-300" />
                    <span className="hidden sm:inline">interviewer</span>
                    <span className="text-[10px] text-zinc-500">⇄</span>
                  </>
                ) : (
                  <>
                    <User className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="hidden sm:inline">candidate</span>
                    <span className="text-[10px] text-emerald-400/70">⇄</span>
                  </>
                )}
              </button>
            )}

            <NotificationBell />

            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-7 h-7 ring-1 ring-white/15 hover:ring-white/35 transition-all",
                },
              }}
            />

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 rounded-md border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </SignedIn>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/[0.08] bg-[#09090b] px-4 py-3 grid grid-cols-2 gap-2 font-mono text-xs"
          >
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-200 hover:border-white/20"
            >
              home
            </Link>
            <Link
              href="/mock-interview"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-200 hover:border-white/20 flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>aura_mock</span>
            </Link>
            <Link
              href="/system-design"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-200 hover:border-white/20 flex items-center gap-1.5"
            >
              <Workflow className="w-3.5 h-3.5 text-emerald-400" />
              <span>architecture</span>
            </Link>
            <Link
              href="/schedule"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-200 hover:border-white/20 flex items-center gap-1.5"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>schedule</span>
            </Link>
            <Link
              href="/recordings"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-200 hover:border-white/20 flex items-center gap-1.5"
            >
              <Video className="w-3.5 h-3.5" />
              <span>recordings</span>
            </Link>
            {isMounted && isInterviewer && (
              <Link
                href="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md bg-zinc-100 text-zinc-950 font-semibold flex items-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>dashboard</span>
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
