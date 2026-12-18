"use client";

import { useState } from "react";
import {
  Play,
  Terminal,
  Mic,
  Workflow,
  Award,
  CheckCircle2,
  Flame,
  Cpu,
} from "lucide-react";

type PreviewMode = "coding" | "aura" | "architecture" | "scorecard";

export default function IdePreviewMockup() {
  const [activeMode, setActiveMode] = useState<PreviewMode>("coding");
  const [selectedLang, setSelectedLang] = useState<"python" | "javascript" | "java">("python");
  const [simQps, setSimQps] = useState<number>(250000);
  const [redisFault, setRedisFault] = useState<boolean>(false);
  const [selectedPersona, setSelectedPersona] = useState<"aura" | "alex" | "elena" | "kai">("aura");

  const codeSamples = {
    python: [
      { ln: "01", code: "from collections import OrderedDict" },
      { ln: "02", code: "" },
      { ln: "03", code: "class LRUCache:" },
      { ln: "04", code: "    def __init__(self, capacity: int):" },
      { ln: "05", code: "        self.capacity = capacity" },
      { ln: "06", code: "        self.cache: OrderedDict[int, int] = OrderedDict()" },
      { ln: "07", code: "" },
      { ln: "08", code: "    def get(self, key: int) -> int:" },
      { ln: "09", code: "        if key not in self.cache:" },
      { ln: "10", code: "            return -1" },
      { ln: "11", code: "        self.cache.move_to_end(key)" },
      { ln: "12", code: "        return self.cache[key]" },
      { ln: "13", code: "" },
      { ln: "14", code: "    def put(self, key: int, value: int) -> None:" },
      { ln: "15", code: "        if key in self.cache:" },
      { ln: "16", code: "            self.cache.move_to_end(key)" },
      { ln: "17", code: "        self.cache[key] = value" },
      { ln: "18", code: "        if len(self.cache) > self.capacity:" },
      { ln: "19", code: "            self.cache.popitem(last=False)" },
    ],
    javascript: [
      { ln: "01", code: "class LRUCache {" },
      { ln: "02", code: "  constructor(capacity) {" },
      { ln: "03", code: "    this.capacity = capacity;" },
      { ln: "04", code: "    this.cache = new Map();" },
      { ln: "05", code: "  }" },
      { ln: "06", code: "  get(key) {" },
      { ln: "07", code: "    if (!this.cache.has(key)) return -1;" },
      { ln: "08", code: "    const val = this.cache.get(key);" },
      { ln: "09", code: "    this.cache.delete(key);" },
      { ln: "10", code: "    this.cache.set(key, val);" },
      { ln: "11", code: "    return val;" },
      { ln: "12", code: "  }" },
      { ln: "13", code: "  put(key, value) {" },
      { ln: "14", code: "    if (this.cache.has(key)) this.cache.delete(key);" },
      { ln: "15", code: "    this.cache.set(key, value);" },
      { ln: "16", code: "    if (this.cache.size > this.capacity)" },
      { ln: "17", code: "      this.cache.delete(this.cache.keys().next().value);" },
      { ln: "18", code: "  }" },
      { ln: "19", code: "}" },
    ],
    java: [
      { ln: "01", code: "import java.util.LinkedHashMap;" },
      { ln: "02", code: "import java.util.Map;" },
      { ln: "03", code: "" },
      { ln: "04", code: "class LRUCache extends LinkedHashMap<Integer, Integer> {" },
      { ln: "05", code: "    private final int capacity;" },
      { ln: "06", code: "    public LRUCache(int capacity) {" },
      { ln: "07", code: "        super(capacity, 0.75f, true);" },
      { ln: "08", code: "        this.capacity = capacity;" },
      { ln: "09", code: "    }" },
      { ln: "10", code: "    public int get(int key) {" },
      { ln: "11", code: "        return super.getOrDefault(key, -1);" },
      { ln: "12", code: "    }" },
      { ln: "13", code: "    @Override" },
      { ln: "14", code: "    protected boolean removeEldestEntry(Map.Entry<Integer, Integer> e) {" },
      { ln: "15", code: "        return size() > capacity;" },
      { ln: "16", code: "    }" },
      { ln: "17", code: "}" },
    ],
  };

  const personaSamples = {
    aura: {
      name: "Aura",
      badge: "BAR_RAISER",
      quote:
        "Gotcha—OrderedDict keeps get and put in O of one. What happens if capacity is set to zero on initialization?",
    },
    alex: {
      name: "Alex",
      badge: "MENTOR",
      quote:
        "Nice direction so far. Take your time tracing move_to_end—how does eviction order change when updating an existing key?",
    },
    elena: {
      name: "Elena",
      badge: "ARCHITECT",
      quote:
        "Clean interface. In a multi-threaded cache service, where would lock contention happen first on move_to_end?",
    },
    kai: {
      name: "Kai",
      badge: "SPEED_COACH",
      quote:
        "Solid O(1) invariant! Let's dry-run capacity=2 with two puts, a get, and an eviction before hitting Run.",
    },
  };

  const activeLines = codeSamples[selectedLang];
  const currentPersona = personaSamples[selectedPersona];
  const dbLoad = redisFault
    ? Math.min(99, Math.round(52 + simQps / 10000))
    : Math.min(82, Math.round(16 + simQps / 8500));

  return (
    <div id="ide-preview" className="scroll-mt-20">
      <div className="rounded-xl border border-white/10 bg-[#0c0c10] overflow-hidden shadow-2xl">
        {/* Top Window Chrome & Mode Switcher */}
        <div className="px-4 py-2.5 border-b border-white/[0.08] bg-[#101016] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 font-mono text-xs text-zinc-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
              <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            </div>
            <span className="text-zinc-500">/</span>
            <span className="text-zinc-200">session_preview</span>
          </div>

          <div className="flex flex-wrap items-center gap-1 font-mono text-[11px]">
            {[
              { id: "coding" as PreviewMode, label: "01_ide.py", icon: Terminal },
              { id: "aura" as PreviewMode, label: "02_aura.voice", icon: Mic },
              { id: "architecture" as PreviewMode, label: "03_atlas.sys", icon: Workflow },
              { id: "scorecard" as PreviewMode, label: "04_verdict.json", icon: Award },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeMode === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveMode(tab.id)}
                  className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isActive
                      ? "bg-zinc-100 text-zinc-950 font-semibold"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mode 1: Coding IDE */}
        {activeMode === "coding" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px] text-left">
            <div className="lg:col-span-8 border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col">
              <div className="px-4 py-2 border-b border-white/[0.06] flex items-center justify-between font-mono text-[11px]">
                <div className="flex items-center gap-1.5">
                  {(["python", "javascript", "java"] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setSelectedLang(lang)}
                      className={`px-2.5 py-1 rounded cursor-pointer transition-colors ${
                        selectedLang === lang
                          ? "bg-white/10 text-zinc-100"
                          : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <Play className="w-3 h-3 fill-emerald-400" />
                  <span>piston_ready</span>
                </span>
              </div>

              <div className="p-4 sm:p-5 font-mono text-xs leading-6 overflow-x-auto flex-1 bg-[#09090d]">
                {activeLines.map((line) => (
                  <div key={line.ln} className="flex gap-4">
                    <span className="text-zinc-600 select-none w-5 text-right shrink-0">
                      {line.ln}
                    </span>
                    <span className="text-zinc-200 whitespace-pre">{line.code}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-4 p-5 bg-[#0c0c10] flex flex-col justify-between gap-4 font-mono">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-[11px] text-zinc-400 border-b border-white/[0.06] pb-2">
                  <span>NEXUS_COPILOT</span>
                  <span className="text-emerald-400">LIVE_AST</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-3 rounded-lg border border-white/[0.08] bg-[#09090d]">
                    <span className="text-[10px] text-zinc-500 block">TIME</span>
                    <span className="text-emerald-400 font-bold">O(1)</span>
                  </div>
                  <div className="p-3 rounded-lg border border-white/[0.08] bg-[#09090d]">
                    <span className="text-[10px] text-zinc-500 block">SPACE</span>
                    <span className="text-zinc-200 font-bold">O(C)</span>
                  </div>
                </div>

                <div className="p-3 rounded-lg border border-white/[0.08] bg-[#09090d] space-y-1.5 text-[11px]">
                  <span className="text-zinc-500 block">EDGE_CASE_PROBE</span>
                  <p className="text-zinc-300 font-sans leading-relaxed">
                    Verify behavior when <code className="font-mono text-zinc-100">capacity &lt;= 0</code> or duplicate keys overwrite prior values.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] flex items-center gap-2 text-[11px] text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>3/3 smoke assertions passed (14ms)</span>
              </div>
            </div>
          </div>
        )}

        {/* Mode 2: Aura Voice */}
        {activeMode === "aura" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px] text-left">
            <div className="lg:col-span-5 p-5 border-b lg:border-b-0 lg:border-r border-white/[0.08] space-y-4">
              <div className="font-mono text-[11px] text-zinc-500">SELECT_PERSONA</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(personaSamples) as Array<keyof typeof personaSamples>).map((key) => {
                  const p = personaSamples[key];
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedPersona(key)}
                      className={`p-3 rounded-lg border text-left font-mono cursor-pointer transition-colors ${
                        selectedPersona === key
                          ? "border-white/30 bg-white/[0.06] text-zinc-100"
                          : "border-white/[0.07] bg-[#09090d] text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      <div className="text-xs font-bold">{p.name}</div>
                      <div className="text-[10px] text-zinc-500 mt-0.5">{p.badge}</div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3 rounded-lg border border-white/[0.08] bg-[#09090d] font-mono text-[11px] space-y-1 text-zinc-400">
                <div className="flex justify-between">
                  <span>PHASE</span>
                  <span className="text-zinc-200">dry_run</span>
                </div>
                <div className="flex justify-between">
                  <span>BARGE_IN</span>
                  <span className="text-emerald-400">analyser_vad</span>
                </div>
                <div className="flex justify-between">
                  <span>HINT_BUDGET</span>
                  <span className="text-zinc-200">0 / 3</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 flex flex-col justify-between bg-[#09090d]">
              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-emerald-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span>{currentPersona.name.toLowerCase()} :: speaking</span>
                  </span>
                  <span className="text-zinc-500">{currentPersona.badge}</span>
                </div>

                <div className="p-5 rounded-xl border border-white/10 bg-[#0e0e13]">
                  <p className="font-mono text-sm sm:text-base text-zinc-100 leading-relaxed">
                    &ldquo;{currentPersona.quote}&rdquo;
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-zinc-500">
                <span>multi_turn_history + code_diff + stdout_context</span>
                <span className="text-zinc-300">Gemini 3.1 Flash Lite</span>
              </div>
            </div>
          </div>
        )}

        {/* Mode 3: Architecture Sim */}
        {activeMode === "architecture" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[380px] text-left">
            <div className="lg:col-span-5 p-5 border-b lg:border-b-0 lg:border-r border-white/[0.08] space-y-5 font-mono">
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-400">TARGET_LOAD</span>
                  <span className="text-zinc-100 font-bold">{(simQps / 1000).toFixed(0)}k QPS</span>
                </div>
                <input
                  type="range"
                  aria-label="Simulate QPS load"
                  min={10000}
                  max={500000}
                  step={10000}
                  value={simQps}
                  onChange={(e) => setSimQps(Number(e.target.value))}
                  className="w-full accent-zinc-200 cursor-pointer"
                />
              </div>

              <button
                onClick={() => setRedisFault((f) => !f)}
                className={`w-full px-4 py-2.5 rounded-lg border font-mono text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  redisFault
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    : "border-white/10 bg-[#09090d] text-zinc-300 hover:border-white/25"
                }`}
              >
                <Flame className="w-4 h-4" />
                <span>{redisFault ? "restore_redis_cluster()" : "inject_redis_outage()"}</span>
              </button>

              <div className="p-3 rounded-lg border border-white/[0.08] bg-[#09090d] space-y-2 text-[11px]">
                <div className="flex justify-between">
                  <span className="text-zinc-500">PRIMARY_DB_CPU</span>
                  <span className={dbLoad > 80 ? "text-rose-400 font-bold" : "text-emerald-400 font-bold"}>
                    {dbLoad}%
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${dbLoad > 80 ? "bg-rose-500" : "bg-emerald-500"}`}
                    style={{ width: `${dbLoad}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 bg-[#09090d] flex flex-col justify-between font-mono text-xs">
              <div className="grid grid-cols-3 gap-3 my-auto">
                {[
                  { name: "api_gateway", status: "HEALTHY", cpu: "32%" },
                  { name: "redis_cluster", status: redisFault ? "DOWN" : "HIT 94%", cpu: redisFault ? "0%" : "24%" },
                  { name: "pg_primary", status: dbLoad > 80 ? "SATURATED" : "OK", cpu: `${dbLoad}%` },
                ].map((node) => (
                  <div
                    key={node.name}
                    className={`p-4 rounded-lg border space-y-2 ${
                      node.status === "DOWN" || node.status === "SATURATED"
                        ? "border-rose-500/40 bg-rose-500/5"
                        : "border-white/10 bg-[#0e0e13]"
                    }`}
                  >
                    <Cpu className="w-4 h-4 text-zinc-400" />
                    <div className="text-zinc-100 font-semibold">{node.name}</div>
                    <div className="text-[10px] text-zinc-400">
                      {node.status} · {node.cpu}
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-4 border-t border-white/[0.06] text-[11px] text-zinc-500">
                Atlas architecture critic evaluates SPOFs, replication lag, and backpressure.
              </div>
            </div>
          </div>
        )}

        {/* Mode 4: Scorecard JSON */}
        {activeMode === "scorecard" && (
          <div className="p-6 bg-[#09090d] min-h-[380px] flex flex-col justify-between text-left font-mono text-xs">
            <pre className="text-zinc-300 leading-6 overflow-x-auto">{`{
  "verdict": "Hire",
  "overallScore": 84,
  "dimensions": {
    "algorithmicRigor": { "score": 88, "note": "O(1) get/put via hash + doubly linked invariants" },
    "codeHygiene":      { "score": 85, "note": "Clean types and explicit capacity guards" },
    "verbalClarity":    { "score": 82, "note": "Proactively stated complexity trade-offs" },
    "edgeDefensiveness":{ "score": 80, "note": "Caught key-overwrite edge case on dry run" }
  },
  "persistedTo": "convex.scorecards"
}`}</pre>
            <div className="pt-4 border-t border-white/[0.06] flex justify-between text-[11px] text-zinc-500">
              <span>Zod-validated · Veritas Board Engine</span>
              <span className="text-emerald-400">audited_record</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
