"use client";

import { useState, useEffect } from "react";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { Terminal, Menu, X, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";

export default function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const assignRole = (role: "interviewer" | "candidate") => {
    if (typeof window !== "undefined") {
      localStorage.setItem("codeview_signup_role", role);
      localStorage.setItem("codeview_test_role", role);
      window.dispatchEvent(new Event("codeview_role_changed"));
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full border-b transition-colors duration-200 ${
        scrolled
          ? "border-white/[0.1] bg-[#09090b]/90 backdrop-blur-md"
          : "border-white/[0.07] bg-[#09090b]/75 backdrop-blur-md"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        {/* Monospace Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-7 h-7 rounded-md bg-zinc-100 text-zinc-950 flex items-center justify-center">
            <Terminal className="w-4 h-4 stroke-[2.25]" />
          </div>
          <span className="font-mono font-bold text-sm tracking-tight text-zinc-100">
            codeview<span className="text-emerald-400">_</span>
          </span>
          <span className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded border border-white/10 text-zinc-400 bg-white/[0.02]">
            v2.4
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-6 font-mono text-xs text-zinc-400">
          <a href="#ide-preview" className="hover:text-zinc-100 transition-colors">
            01.studio
          </a>
          <a href="#aura-spotlight" className="hover:text-zinc-100 transition-colors">
            02.personas
          </a>
          <a href="#modules" className="hover:text-zinc-100 transition-colors">
            03.modules
          </a>
          <a href="#auth-section" className="hover:text-zinc-100 transition-colors">
            04.access
          </a>
        </nav>

        {/* Auth Actions */}
        <div className="flex items-center gap-2">
          <SignInButton mode="modal">
            <button className="px-3 py-1.5 rounded-md font-mono text-xs text-zinc-300 hover:text-white border border-white/10 hover:border-white/25 bg-white/[0.02] transition-colors cursor-pointer">
              sign_in
            </button>
          </SignInButton>

          <SignUpButton mode="modal">
            <button
              onClick={() => assignRole("interviewer")}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md font-mono text-xs font-semibold bg-zinc-100 text-zinc-950 hover:bg-white transition-colors cursor-pointer"
            >
              <span>launch_workspace</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </SignUpButton>

          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-1.5 rounded-md border border-white/10 text-zinc-300 hover:text-white cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden border-t border-white/[0.08] bg-[#09090b] px-4 py-4 space-y-3 font-mono text-xs"
          >
            <div className="grid grid-cols-2 gap-2">
              <a
                href="#ide-preview"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-300 hover:text-white"
              >
                01.studio
              </a>
              <a
                href="#aura-spotlight"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-300 hover:text-white"
              >
                02.personas
              </a>
              <a
                href="#modules"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-300 hover:text-white"
              >
                03.modules
              </a>
              <a
                href="#auth-section"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-md border border-white/[0.08] text-zinc-300 hover:text-white"
              >
                04.access
              </a>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <SignUpButton mode="modal">
                <button
                  onClick={() => {
                    assignRole("candidate");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 px-3 rounded-md border border-emerald-500/30 text-emerald-300 text-center cursor-pointer"
                >
                  as_candidate
                </button>
              </SignUpButton>
              <SignUpButton mode="modal">
                <button
                  onClick={() => {
                    assignRole("interviewer");
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 px-3 rounded-md bg-zinc-100 text-zinc-950 font-semibold text-center cursor-pointer"
                >
                  as_interviewer
                </button>
              </SignUpButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
