import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { Input } from "./ui/input";
import { Video, Link2, ArrowRight } from "lucide-react";
import useMeetingActions from "@/hooks/useMeetingActions";

interface MeetingModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  isJoinMeeting: boolean;
}

function MeetingModal({ isOpen, onClose, title, isJoinMeeting }: MeetingModalProps) {
  const [meetingUrl, setMeetingUrl] = useState("");
  const { createInstantMeeting, joinMeeting } = useMeetingActions();

  const handleStart = () => {
    if (isJoinMeeting) {
      const meetingId = meetingUrl.trim().split("/").pop();
      if (meetingId) joinMeeting(meetingId);
    } else {
      createInstantMeeting();
    }

    setMeetingUrl("");
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#0c0c10] border border-white/12 sm:max-w-[440px] text-zinc-100 rounded-xl p-6 shadow-2xl">
        <DialogHeader className="space-y-3">
          <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/10 flex items-center justify-center text-emerald-400">
            {isJoinMeeting ? <Link2 className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </div>
          <div>
            <DialogTitle className="font-mono text-lg font-bold text-zinc-100 tracking-tight">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs text-zinc-400 mt-1">
              {isJoinMeeting
                ? "Paste the meeting URL or room ID provided by your interviewer."
                : "Spin up an encrypted WebRTC coding room with live Monaco editor and co-pilot."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {isJoinMeeting && (
            <div className="space-y-1.5">
              <label htmlFor="meeting-room-input" className="font-mono text-[11px] text-zinc-400 block">
                room_id_or_url
              </label>
              <Input
                id="meeting-room-input"
                placeholder="https://.../meeting/xyz or room_id"
                value={meetingUrl}
                onChange={(e) => setMeetingUrl(e.target.value)}
                className="h-10 px-3 rounded-lg bg-[#09090d] border-white/10 text-zinc-100 placeholder:text-zinc-600 text-xs font-mono"
                autoFocus
              />
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.08] font-mono">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-white/10 hover:border-white/25 bg-[#101016] text-xs text-zinc-300 hover:text-white cursor-pointer"
            >
              cancel
            </button>
            <button
              onClick={handleStart}
              disabled={isJoinMeeting && !meetingUrl.trim()}
              className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <span>{isJoinMeeting ? "join_room()" : "start_call()"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default MeetingModal;
