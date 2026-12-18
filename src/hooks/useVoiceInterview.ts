"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { PersonaVoiceProfile } from "@/constants/personas";

export type AuraEmotion =
  | "encouraging"
  | "curious"
  | "empathetic"
  | "celebratory"
  | "analytical";

export interface EmotionProsodyConfig {
  pitchOffset: number;
  rateOffset: number;
  volume: number;
}

export const EMOTION_PROSODY: Record<AuraEmotion, EmotionProsodyConfig> = {
  celebratory: { pitchOffset: 0.04, rateOffset: 0.03, volume: 1.0 },
  encouraging: { pitchOffset: 0.02, rateOffset: 0.0, volume: 1.0 },
  curious: { pitchOffset: 0.015, rateOffset: -0.01, volume: 0.98 },
  empathetic: { pitchOffset: -0.02, rateOffset: -0.05, volume: 0.96 },
  analytical: { pitchOffset: 0.0, rateOffset: 0.01, volume: 1.0 },
};

/**
 * Normalizes LLM output into natural spoken English for TTS.
 */
export function prepareSpeechText(rawText: string): string {
  if (!rawText) return "";

  let text = rawText;

  text = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/^#+\s+/gm, "")
    .replace(/^[*\-+]\s+/gm, "")
    .replace(/^\d+\.\s+/gm, "");

  // Algorithmic Big-O & common CS terms
  text = text
    .replace(/O\(\s*1\s*\)/gi, "O of one")
    .replace(/O\(\s*n\s*\^\s*2\s*\)/gi, "O of N squared")
    .replace(/O\(\s*n\s*log\s*n\s*\)/gi, "O of N log N")
    .replace(/O\(\s*log\s*n\s*\)/gi, "O of log N")
    .replace(/O\(\s*n\s*\)/gi, "O of N")
    .replace(/O\(\s*m\s*\*\s*n\s*\)/gi, "O of M times N")
    .replace(/O\(\s*v\s*\+\s*e\s*\)/gi, "O of V plus E")
    .replace(/O\(\s*2\s*\^\s*n\s*\)/gi, "O of two to the N")
    .replace(/\bBFS\b/g, "B F S")
    .replace(/\bDFS\b/g, "D F S")
    .replace(/\bLRU\b/g, "L R U")
    .replace(/\bQPS\b/g, "Q P S")
    .replace(/\bAPI\b/g, "A P I")
    .replace(/\bSQL\b/g, "sequel");

  // Code operators & punctuation that cause harsh TTS stumbles
  text = text
    .replace(/\s*—\s*/g, ", ")
    .replace(/===/g, " equals ")
    .replace(/!==/g, " does not equal ")
    .replace(/==/g, " equals ")
    .replace(/!=/g, " is not equal to ")
    .replace(/>=/g, " is greater than or equal to ")
    .replace(/<=/g, " is less than or equal to ")
    .replace(/=>/g, " returns ")
    .replace(/&&/g, " and ")
    .replace(/\|\|/g, " or ")
    .replace(/\+\+/g, " plus plus ")
    .replace(/--/g, " minus minus ")
    .replace(/([a-zA-Z0-9_$]+)\[\s*([a-zA-Z0-9_$]+)\s*\]/g, "$1 at index $2")
    .replace(/\[\s*([a-zA-Z0-9_$]+)\s*,\s*([a-zA-Z0-9_$]+)\s*\]/g, "indices $1 and $2")
    .replace(/\[\s*i\s*\]/g, " at index i")
    .replace(/\[\s*j\s*\]/g, " at index j")
    .replace(/\[\s*k\s*\]/g, " at index k");

  // Natural conversational contractions
  text = text
    .replace(/\bI am\b/g, "I'm")
    .replace(/\bWe will\b/g, "We'll")
    .replace(/\bwe will\b/g, "we'll")
    .replace(/\bYou will\b/g, "You'll")
    .replace(/\byou will\b/g, "you'll")
    .replace(/\bYou are\b/g, "You're")
    .replace(/\byou are\b/g, "you're")
    .replace(/\bIt is\b/g, "It's")
    .replace(/\bit is\b/g, "it's")
    .replace(/\bThat is\b/g, "That's")
    .replace(/\bthat is\b/g, "that's")
    .replace(/\bdo not\b/g, "don't")
    .replace(/\bdoes not\b/g, "doesn't")
    .replace(/\bcannot\b/g, "can't")
    .replace(/\bLet us\b/g, "Let's")
    .replace(/\blet us\b/g, "let's")
    .replace(/\.{4,}/g, "...")
    .replace(/\s+/g, " ")
    .trim();

  return text;
}

function splitIntoSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"'])/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text];
}

const FEMALE_KEYWORDS = [
  "ava",
  "aria",
  "jenny",
  "samantha",
  "zoe",
  "allison",
  "victoria",
  "serena",
  "karen",
  "tessa",
  "moira",
  "sonia",
  "libby",
  "michelle",
  "emma",
  "olivia",
];

const MALE_KEYWORDS = [
  "andrew",
  "guy",
  "ryan",
  "davis",
  "christopher",
  "steffan",
  "tony",
  "eric",
  "brian",
  "aaron",
  "matthew",
  "daniel",
  "jamie",
  "liam",
  "arthur",
  "oliver",
  "male",
];

export function selectBestVoiceForProfile(
  voices: SpeechSynthesisVoice[],
  profile?: PersonaVoiceProfile
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  const candidatePool = englishVoices.length > 0 ? englishVoices : voices;
  const targetGender = profile?.gender || "female";

  const scored = candidatePool.map((voice) => {
    let score = 0;
    const name = voice.name.toLowerCase();
    const uri = (voice.voiceURI || "").toLowerCase();

    const isRobotic = [
      "bad news",
      "bahh",
      "bells",
      "boing",
      "bubbles",
      "cellos",
      "deranged",
      "good news",
      "hysterical",
      "organ",
      "superstar",
      "trinoids",
      "whisper",
      "zarvox",
      "albert",
      "fred",
      "junior",
      "ralph",
      "wobble",
      "eddy",
      "reed",
      "rocko",
    ].some((term) => name.includes(term) || uri.includes(term));

    if (isRobotic) score -= 1000;

    if (name.includes("natural") || uri.includes("natural")) score += 200;
    if (name.includes("neural") || uri.includes("neural")) score += 190;
    if (name.includes("premium") || uri.includes("premium")) score += 180;
    if (name.includes("enhanced") || uri.includes("enhanced")) score += 150;
    if (name.includes("online") || uri.includes("online")) score += 110;
    if (name.includes("google") && name.includes("english")) score += 85;

    if (profile?.preferredKeywords?.some((kw) => name.includes(kw))) {
      score += 140;
    }

    const matchesTargetGender = (
      targetGender === "male" ? MALE_KEYWORDS : FEMALE_KEYWORDS
    ).some((kw) => name.includes(kw));
    const matchesOppositeGender = (
      targetGender === "male" ? FEMALE_KEYWORDS : MALE_KEYWORDS
    ).some((kw) => name.includes(kw));

    if (matchesTargetGender) score += 120;
    if (matchesOppositeGender) score -= 80;

    if (voice.lang === "en-US" || voice.lang === "en_US") score += 25;
    else if (voice.lang.startsWith("en")) score += 10;

    if (name.includes("compact")) score -= 40;

    return { voice, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice || candidatePool[0];
}

interface UseVoiceInterviewOptions {
  onSpeechResult?: (transcript: string) => void;
  voiceProfile?: PersonaVoiceProfile;
}

export function useVoiceInterview({
  onSpeechResult,
  voiceProfile,
}: UseVoiceInterviewOptions = {}) {
  const [isSupported, setIsSupported] = useState<boolean>(true);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [currentTranscript, setCurrentTranscript] = useState<string>("");
  const [audioLevel, setAudioLevel] = useState<number>(0);
  const [currentEmotion, setCurrentEmotion] = useState<AuraEmotion>("encouraging");
  const [activeVoiceName, setActiveVoiceName] = useState<string>("Natural Browser Voice");
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>("");
  const [speechRateMultiplier, setSpeechRateMultiplier] = useState<number>(1.0);

  const recognitionRef = useRef<any>(null);
  const synthRef = useRef<SpeechSynthesis | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const selectedVoiceURIRef = useRef<string>("");
  const speechRateMultiplierRef = useRef<number>(1.0);
  const voiceProfileRef = useRef<PersonaVoiceProfile | undefined>(voiceProfile);
  selectedVoiceURIRef.current = selectedVoiceURI;
  speechRateMultiplierRef.current = speechRateMultiplier;
  voiceProfileRef.current = voiceProfile;

  const isListeningRef = useRef<boolean>(false);
  const isAuraSpeakingRef = useRef<boolean>(false);
  const speakSessionIdRef = useRef<number>(0);
  const keepAliveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const accumulatedSpeechRef = useRef<string>("");
  const latestInterimRef = useRef<string>("");
  const onSpeechResultRef = useRef(onSpeechResult);
  onSpeechResultRef.current = onSpeechResult;

  // Web Audio API mic analyzer refs (real audio metering + barge-in)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const meterRafRef = useRef<number | null>(null);
  const bargeInCounterRef = useRef<number>(0);

  const stopKeepAlive = useCallback(() => {
    if (keepAliveTimerRef.current) {
      clearInterval(keepAliveTimerRef.current);
      keepAliveTimerRef.current = null;
    }
  }, []);

  const flushAccumulatedSpeech = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    const text = `${accumulatedSpeechRef.current} ${latestInterimRef.current}`
      .replace(/\s+/g, " ")
      .trim();
    accumulatedSpeechRef.current = "";
    latestInterimRef.current = "";
    setCurrentTranscript("");
    setAudioLevel(0);
    if (text && onSpeechResultRef.current && !isAuraSpeakingRef.current) {
      onSpeechResultRef.current(text);
    }
  }, []);

  const stopMicMeter = useCallback(() => {
    if (meterRafRef.current) {
      cancelAnimationFrame(meterRafRef.current);
      meterRafRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const startMicMeter = useCallback(async () => {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) return;
    if (micStreamRef.current) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      micStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        if (!isListeningRef.current) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const normalized = Math.min(100, Math.round((avg / 75) * 100));

        if (!isAuraSpeakingRef.current) {
          setAudioLevel(normalized);
        } else if (normalized > 58) {
          bargeInCounterRef.current += 1;
          if (bargeInCounterRef.current >= 8) {
            bargeInCounterRef.current = 0;
            speakSessionIdRef.current += 1;
            stopKeepAlive();
            synthRef.current?.cancel();
            isAuraSpeakingRef.current = false;
            setIsSpeaking(false);
            if (recognitionRef.current && isListeningRef.current) {
              try {
                recognitionRef.current.start();
              } catch {}
            }
          }
        } else {
          bargeInCounterRef.current = Math.max(0, bargeInCounterRef.current - 1);
        }

        meterRafRef.current = requestAnimationFrame(tick);
      };

      meterRafRef.current = requestAnimationFrame(tick);
    } catch {
      // Permission declined or unavailable
    }
  }, [stopKeepAlive]);

  // Re-pick ideal voice automatically when persona voiceProfile changes
  useEffect(() => {
    if (voicesRef.current.length === 0) return;
    const best = selectBestVoiceForProfile(voicesRef.current, voiceProfile);
    if (best) {
      setSelectedVoiceURI(best.voiceURI);
      setActiveVoiceName(best.name);
    }
  }, [voiceProfile]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    synthRef.current = window.speechSynthesis;

    const loadVoices = () => {
      if (!synthRef.current) return;
      const available = synthRef.current.getVoices();
      if (available && available.length > 0) {
        voicesRef.current = available;
        const englishOnly = available.filter((v) => v.lang.toLowerCase().startsWith("en"));
        setAvailableVoices(englishOnly.length > 0 ? englishOnly : available);
        const best = selectBestVoiceForProfile(available, voiceProfileRef.current);
        if (best) {
          setActiveVoiceName(best.name);
          if (!selectedVoiceURIRef.current) {
            setSelectedVoiceURI(best.voiceURI);
          }
        }
      }
    };

    loadVoices();
    if (synthRef.current.onvoiceschanged !== undefined) {
      synthRef.current.onvoiceschanged = loadVoices;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      if (isAuraSpeakingRef.current) return;

      let interim = "";
      let newFinals = "";

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          newFinals += " " + transcript;
        } else {
          interim += " " + transcript;
        }
      }

      if (newFinals.trim()) {
        accumulatedSpeechRef.current = `${accumulatedSpeechRef.current} ${newFinals}`
          .replace(/\s+/g, " ")
          .trim();
      }
      latestInterimRef.current = interim.trim();

      const livePreview = `${accumulatedSpeechRef.current} ${latestInterimRef.current}`
        .replace(/\s+/g, " ")
        .trim();
      setCurrentTranscript(livePreview);

      if (!micStreamRef.current && livePreview) {
        setAudioLevel(Math.min(95, Math.max(22, livePreview.length * 3)));
      }

      if (livePreview) {
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = setTimeout(() => {
          flushAccumulatedSpeech();
        }, 1400);
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        isListeningRef.current = false;
        setIsListening(false);
        stopMicMeter();
      }
    };

    recognition.onend = () => {
      if (accumulatedSpeechRef.current.trim() && !isAuraSpeakingRef.current) {
        flushAccumulatedSpeech();
      }

      if (isListeningRef.current && !isAuraSpeakingRef.current) {
        try {
          recognition.start();
        } catch {}
      }
    };

    recognitionRef.current = recognition;

    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      stopKeepAlive();
      stopMicMeter();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      synthRef.current?.cancel();
    };
  }, [flushAccumulatedSpeech, stopMicMeter, stopKeepAlive]);

  const speak = useCallback(
    (
      rawText: string,
      emotion: AuraEmotion = "encouraging",
      overrideProfile?: PersonaVoiceProfile
    ) => {
      if (typeof window === "undefined" || !synthRef.current || !rawText) return;

      const text = prepareSpeechText(rawText);
      if (!text) return;

      const sessionId = ++speakSessionIdRef.current;
      isAuraSpeakingRef.current = true;
      setCurrentEmotion(emotion || "encouraging");
      stopKeepAlive();

      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }

      const sentences = splitIntoSentences(text);
      const activeProfile = overrideProfile || voiceProfileRef.current;

      // Chromium speechSynthesis keep-alive every 9s prevents silent playback stalls
      keepAliveTimerRef.current = setInterval(() => {
        if (synthRef.current?.speaking && !synthRef.current.paused) {
          synthRef.current.pause();
          synthRef.current.resume();
        }
      }, 9_000);

      const finishSpeaking = () => {
        if (sessionId !== speakSessionIdRef.current) return;
        stopKeepAlive();
        setIsSpeaking(false);
        setAudioLevel(0);
        setTimeout(() => {
          if (sessionId !== speakSessionIdRef.current) return;
          isAuraSpeakingRef.current = false;
          if (isListeningRef.current && recognitionRef.current) {
            try {
              recognitionRef.current.start();
            } catch {}
          }
        }, 320);
      };

      const speakNextSentence = (idx: number) => {
        if (!synthRef.current || sessionId !== speakSessionIdRef.current) return;
        if (idx >= sentences.length) {
          finishSpeaking();
          return;
        }

        let voices = voicesRef.current;
        if (!voices || voices.length === 0) {
          voices = synthRef.current.getVoices() || [];
          if (voices.length > 0) voicesRef.current = voices;
        }

        const sentenceText = sentences[idx];
        const utterance = new SpeechSynthesisUtterance(sentenceText);
        utterance.lang = "en-US";

        const prosody = EMOTION_PROSODY[emotion] || EMOTION_PROSODY.encouraging;
        const baseRate = activeProfile?.baseRate ?? 0.94;
        const basePitch = activeProfile?.basePitch ?? 1.02;
        const mult = speechRateMultiplierRef.current || 1.0;

        const isQuestion = sentenceText.endsWith("?");
        const isFinalSentence = idx === sentences.length - 1 && sentences.length > 1;
        const questionLift = isQuestion ? (activeProfile?.questionPitchLift ?? 0.025) : 0;
        const closingRelax = isFinalSentence ? -0.025 : 0;

        utterance.rate = Math.min(
          1.45,
          Math.max(0.7, (baseRate + prosody.rateOffset + closingRelax) * mult)
        );
        utterance.pitch = Math.min(
          1.3,
          Math.max(0.75, basePitch + prosody.pitchOffset + questionLift)
        );
        utterance.volume = prosody.volume;

        if (voices.length > 0) {
          const chosenVoice =
            !overrideProfile && selectedVoiceURIRef.current
              ? voices.find((v) => v.voiceURI === selectedVoiceURIRef.current)
              : null;
          const targetVoice =
            chosenVoice || selectBestVoiceForProfile(voices, activeProfile);
          if (targetVoice) {
            utterance.voice = targetVoice;
            setActiveVoiceName(targetVoice.name);
          }
        }

        utterance.onstart = () => {
          if (sessionId !== speakSessionIdRef.current) return;
          setIsSpeaking(true);
          setAudioLevel(60);
        };

        utterance.onend = () => {
          if (sessionId !== speakSessionIdRef.current) return;
          const basePause = activeProfile?.sentencePauseMs ?? 170;
          const pauseMs =
            sentenceText.endsWith("?") || sentenceText.endsWith("...")
              ? basePause + 55
              : basePause;
          setTimeout(() => speakNextSentence(idx + 1), pauseMs);
        };

        utterance.onerror = () => {
          finishSpeaking();
        };

        try {
          if (synthRef.current.paused) synthRef.current.resume();
          synthRef.current.speak(utterance);
        } catch {
          finishSpeaking();
        }
      };

      if (synthRef.current.speaking || synthRef.current.pending) {
        synthRef.current.cancel();
        setTimeout(() => speakNextSentence(0), 60);
      } else {
        speakNextSentence(0);
      }
    },
    [stopKeepAlive]
  );

  const stopSpeaking = useCallback(() => {
    speakSessionIdRef.current += 1;
    stopKeepAlive();
    if (synthRef.current) {
      synthRef.current.cancel();
      setIsSpeaking(false);
      setAudioLevel(0);
      isAuraSpeakingRef.current = false;
      if (isListeningRef.current && recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {}
      }
    }
  }, [stopKeepAlive]);

  const startListening = useCallback(() => {
    isListeningRef.current = true;
    setIsListening(true);
    startMicMeter();
    if (!recognitionRef.current || isAuraSpeakingRef.current) return;
    try {
      recognitionRef.current.start();
    } catch {}
  }, [startMicMeter]);

  const stopListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    stopMicMeter();
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    accumulatedSpeechRef.current = "";
    latestInterimRef.current = "";
    setCurrentTranscript("");
    setAudioLevel(0);
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch {}
  }, [stopMicMeter]);

  const toggleListening = useCallback(() => {
    if (isListeningRef.current) {
      stopListening();
    } else {
      startListening();
    }
  }, [startListening, stopListening]);

  const commitCurrentSpeech = useCallback(() => {
    flushAccumulatedSpeech();
  }, [flushAccumulatedSpeech]);

  return {
    isSupported,
    isListening,
    isSpeaking,
    currentTranscript,
    audioLevel,
    currentEmotion,
    activeVoiceName,
    availableVoices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    speechRateMultiplier,
    setSpeechRateMultiplier,
    speak,
    stopSpeaking,
    startListening,
    stopListening,
    toggleListening,
    commitCurrentSpeech,
  };
}
