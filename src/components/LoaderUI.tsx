import { LoaderIcon } from "lucide-react";

function LoaderUI() {
  return (
    <div className="h-[calc(100vh-3.5rem)] flex flex-col items-center justify-center gap-3">
      <LoaderIcon className="h-6 w-6 animate-spin text-zinc-400" />
      <span className="font-mono text-xs text-zinc-500">loading_workspace...</span>
    </div>
  );
}

export default LoaderUI;
