import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { NARRATION_EMPHASIS, getNarrationFrame } from "@/lib/narration";
import { Preloader } from "@/components/layout/Preloader";
import { Button } from "@/components/ui/button";
import { InfiniteSlider } from "@/components/ui/infinite-slider";
import OrbAnswerInput from "@/components/ui/ai-thinking-orb-and-input";
import CinematicScrol from "@/components/ui/scroll-triggered-video-hero";
import { DrawLineText } from "@/components/ui/draw-line-text";
const logo = "https://agenciaafrica.lovable.app/__l5e/assets-v1/42641b7a-09e8-4bc3-996b-9634277af170/africa-logo.png";
const introLogo = "/africa-logo-official.png";
const backgroundTrack = "/audio/trilha.mp3";
const narrationUrl = "/audio/africa-narracao.mp3";
// Local 720p masters: the Pexels originals ran to 62-71 MB each and starved the
// audio streams while they downloaded.
const lionForestUrl = "/video/lion-forest.mp4";
const introVideoUrls = ["/video/africa-bg.mp4", lionForestUrl] as const;
const heroVideoUrls = [
  lionForestUrl,
  "/video/savana.mp4",
  "/video/lion-golden.mp4",
  "/video/forest.mp4",
  "/video/portrait-01.mp4",
  "/video/portrait-02.mp4",
] as const;

function SiteVideoBackdrop({ urls, active, opacity = 1 }: { urls: readonly string[]; active: boolean; opacity?: number }) {
  const videos = useRef<Array<HTMLVideoElement | null>>([]);
  const current = useRef(0);
  const incoming = useRef<number | null>(null);
  const pending = useRef<number | null>(null);
  const beginRef = useRef<(index: number) => void>(() => {});
  const preRollTimers = useRef<number[]>([]);
  const [currentLayer, setCurrentLayer] = useState(0);
  const [incomingLayer, setIncomingLayer] = useState<number | null>(null);

  useEffect(() => {
    const timers = preRollTimers.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    if (!active) {
      videos.current.forEach((video) => video?.pause());
      return;
    }

    if (urls.length < 2) {
      const first = videos.current[0];
      if (first?.paused) void first.play().catch(() => {});
      return () => first?.pause();
    }

    let transitionTimer = 0;
    let holdTimer = 0;

    /* Pull the clip that comes after the incoming one while the crossfade runs,
       so the next hand-over never starts on an empty buffer. */
    const warm = (index: number) => {
      const video = videos.current[index];
      if (!video) return;
      video.preload = "auto";
      // load() restarts the fetch and throws away buffered data, so only use it
      // on a clip that has never been touched.
      if (video.readyState === 0) video.load();
    };

    /* Hold each clip until just before it would have to restart, so a short clip
       never loops while the viewer can see it. */
    const hold = () => {
      const video = videos.current[current.current];
      const remaining = Number.isFinite(video?.duration ?? NaN)
        ? (video as HTMLVideoElement).duration - (video as HTMLVideoElement).currentTime
        : HOLD_MS / 1000;
      const wait = Math.max(MIN_HOLD_MS, Math.min(HOLD_MS, (remaining - CROSSFADE_MS / 1000) * 1000));
      holdTimer = window.setTimeout(() => begin((current.current + 1) % urls.length), wait);
    };

    const begin = (index: number) => {
      if (incoming.current !== null || index === current.current) return;
      const next = videos.current[index];
      if (!next) return;
      pending.current = index;
      if (next.readyState < 2) {
        next.preload = "auto";
        next.load();
        return;
      }

      pending.current = null;
      if (next.ended) next.currentTime = 0;
      void next.play().catch(() => {});
      incoming.current = index;
      setIncomingLayer(index);
      warm((index + 1) % urls.length);
      transitionTimer = window.setTimeout(() => {
        const previous = current.current;
        current.current = index;
        setCurrentLayer(index);
        incoming.current = null;
        setIncomingLayer(null);
        videos.current[previous]?.pause();
        hold();
      }, CROSSFADE_MS);
    };
    beginRef.current = begin;

    const first = videos.current[current.current];
    if (first && first.paused) void first.play().catch(() => {});
    warm((current.current + 1) % urls.length);
    hold();
    return () => {
      window.clearTimeout(holdTimer);
      window.clearTimeout(transitionTimer);
      beginRef.current = () => {};
      pending.current = null;
      incoming.current = null;
      videos.current.forEach((video) => video?.pause());
    };
  }, [active, urls.length]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 isolate overflow-hidden bg-[radial-gradient(ellipse_at_62%_38%,#33452b_0%,#182016_48%,#080a08_100%)]">
      {urls.map((src, index) => (
        <video
          key={src}
          ref={(element) => { videos.current[index] = element; }}
          src={src}
          muted
          playsInline
          autoPlay={active && index === 0}
          preload={index === 0 ? "auto" : "none"}
          onCanPlay={() => {
            if (index === pending.current) beginRef.current(index);
            else if (active && index === current.current) void videos.current[index]?.play().catch(() => {});
          }}
          onEnded={() => {
            const video = videos.current[index];
            if (!video) return;
            if (index === current.current || index === incoming.current) {
              beginRef.current((index + 1) % urls.length);
            }
            // Re-prime while the layer is on its way out: seeking at show time
            // would hand the viewer a stalled first frame.
            video.currentTime = 0;
            void video.play().catch(() => {});
            preRollTimers.current.push(
              window.setTimeout(() => {
                if (index !== current.current && index !== incoming.current) video.pause();
              }, PRE_ROLL_MS),
            );
          }}
          onError={() => {
            const video = videos.current[index];
            if (video) video.style.visibility = "hidden";
            if (pending.current === index) pending.current = null;
          }}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-[1250ms] ease-in-out motion-reduce:transition-none"
          style={{
            opacity: (index === incomingLayer || (incomingLayer === null && index === currentLayer) ? 1 : 0) * opacity,
            transform: "translate3d(0,0,0)",
            backfaceVisibility: "hidden",
          }}
        />
      ))}
    </div>
  );
}

const PARTNER_LOGOS = [
  { src: "/partner-logos/google_ads.png", name: "Google Ads" },
  { src: "/partner-logos/meta.png", name: "Meta" },
  { src: "/partner-logos/google_partner.png", name: "Google Partner" },
  { src: "/partner-logos/youtube.png", name: "YouTube" },
  { src: "/partner-logos/google_analytics.png", name: "Google Analytics" },
  { src: "/partner-logos/google_tag_manager.png", name: "Google Tag Manager" },
  { src: "/partner-logos/google_workspace.png", name: "Google Workspace" },
  { src: "/partner-logos/looker_studio.png", name: "Looker Studio" },
  { src: "/partner-logos/tiktok.png", name: "TikTok" },
  { src: "/partner-logos/rd_station.png", name: "RD Station" },
  { src: "/partner-logos/hubspot.png", name: "HubSpot" },
] as const;

type VoiceRecognitionEvent = {
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};
type VoiceRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: VoiceRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};
type VoiceRecognitionConstructor = new () => VoiceRecognition;
type WindowWithVoiceRecognition = Window & {
  SpeechRecognition?: VoiceRecognitionConstructor;
  webkitSpeechRecognition?: VoiceRecognitionConstructor;
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AFRICA — Marketing digital de alta performance" },
      { name: "description", content: "Tráfego pago, automação de leads, branding e landing pages de alta performance. Responda o briefing da AFRICA e receba uma estratégia sob medida." },
    ],
    links: [{ rel: "canonical", href: "https://agenciaafrica.com.br/" }],
  }),
  component: Index,
});

type Q = { id: string; q: string; hint?: string; options?: string[]; long?: boolean; type?: string };
type Phase = "start" | "narrating" | "writing" | "logo" | "briefing";

// The soundtrack steps down while a voice speaks and steps back up when it
// stops. Calibrated against the shipped bed (-15.6 dBFS RMS): full sits just
// under the page, ducked sits ~6 dB below the voice-over.
const MUSIC_DUCKED = 0.2;
const CROSSFADE_MS = 1250;
const HOLD_MS = 8000;
const MIN_HOLD_MS = 2500;
const PRE_ROLL_MS = 1500;
const MUSIC_FULL = 0.45;

const volumeRamps = new WeakMap<HTMLAudioElement, number>();

/* Slides an audio element's volume so level changes are never abrupt. */
function rampVolume(audio: HTMLAudioElement, to: number, seconds: number) {
  const pending = volumeRamps.get(audio);
  if (pending !== undefined) cancelAnimationFrame(pending);
  const from = audio.volume;
  const beganAt = performance.now();
  const advance = () => {
    const k = Math.min(1, (performance.now() - beganAt) / (seconds * 1000));
    audio.volume = from + (to - from) * k;
    if (k < 1) volumeRamps.set(audio, requestAnimationFrame(advance));
    else volumeRamps.delete(audio);
  };
  advance();
}

const QUESTIONS: Q[] = [
  { id: "nome", q: "Qual é o seu **nome**?", hint: "Vamos começar pelo básico." },
  { id: "empresa", q: "Qual o nome da sua **empresa** ou marca?" },
  { id: "contato", q: "Qual seu **WhatsApp** ou e-mail?", type: "text" },
  { id: "segmento", q: "Em qual **segmento** você atua?", hint: "Ex.: moda, saúde, educação, imobiliário..." },
  { id: "oferta", q: "O que você **vende**? Descreva seu produto ou serviço principal.", long: true },
  { id: "publico", q: "Quem é o seu **cliente ideal**?", hint: "Idade, região, interesses, dores.", long: true },
  { id: "objetivo", q: "Qual o principal **objetivo** da campanha?", options: ["Gerar leads", "Vender online", "Reconhecimento de marca", "Mais seguidores", "Atendimento no WhatsApp"] },
  { id: "canais", q: "Em quais **canais** quer anunciar?", options: ["Meta (Instagram/Facebook)", "Google Ads", "TikTok Ads", "YouTube", "LinkedIn", "Ainda não sei"] },
  { id: "historico", q: "Você já investiu em **tráfego pago** antes?", options: ["Sim, com agência", "Sim, por conta própria", "Nunca investi"] },
  { id: "verba", q: "Qual a **verba mensal** prevista para anúncios?", options: ["Até R$ 1.000", "R$ 1.000 a R$ 3.000", "R$ 3.000 a R$ 10.000", "Acima de R$ 10.000"] },
  { id: "concorrentes", q: "Quem são seus principais **concorrentes**?", long: true },
  { id: "diferencial", q: "O que faz sua marca ser **única**?", long: true },
  { id: "extra", q: "Algo mais que **devemos saber**?", hint: "Prazos, materiais, expectativas.", long: true },
];

const QUESTION_AUDIO_URLS = QUESTIONS.map((_, index) => `/audio/questions/q${String(index + 1).padStart(2, "0")}.mp3`);
const COMPLETION_AUDIO_URL = "/audio/questions/completion.mp3";

function Index() {
  const [step, setStep] = useState(-2);
  const [phase, setPhase] = useState<Phase>("start");
  const [introFading, setIntroFading] = useState(false);
  const [wordmarkComplete, setWordmarkComplete] = useState(false);
  const [wordmarkLogoVisible, setWordmarkLogoVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [value, setValue] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const voiceModeRef = useRef(false);
  const stepRef = useRef(step);
  const changingStepRef = useRef(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [landingVisible, setLandingVisible] = useState(false);
  const [landingFadeIn, setLandingFadeIn] = useState(false);
  const landingTimerRef = useRef<number | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const musicRef = useRef<HTMLAudioElement>(null);
  const narrationRef = useRef<HTMLAudioElement>(null);
  const questionNarrationRef = useRef<HTMLAudioElement>(null);
  const answerReplyRef = useRef<HTMLAudioElement>(null);
  const pendingReplyUrlRef = useRef<string | null>(null);
  const questionAudioActiveRef = useRef(false);
  const startedRef = useRef(false);
  const wordmarkFinishedRef = useRef(false);
  const showIntro = phase !== "briefing";
  const revealLanding = () => {
    setLandingVisible(true);
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => setLandingFadeIn(true)));
  };
  const finishWordmark = useCallback(() => {
    if (wordmarkFinishedRef.current) return;
    wordmarkFinishedRef.current = true;
    setWordmarkComplete(true);
  }, []);

  // One tap on "Iniciar" starts both soundtracks together: the looping
  // background track and the voice-over. Browsers only allow audible playback
  // from inside a gesture, so both play() calls live in this handler. The track
  // stays ducked under the narration and comes back up once the voice ends.
  const beginIntro = () => {
    if (startedRef.current) return;
    startedRef.current = true;
    const music = musicRef.current;
    if (music) {
      music.volume = MUSIC_DUCKED;
      music.play()
        .then(() => setMusicPlaying(true))
        .catch(() => setMusicPlaying(false));
    }
    narrationRef.current?.play().catch(() => {});
    setPhase("narrating");
  };

  useEffect(() => {
    if (phase !== "logo") return;
    const fadeTimer = window.setTimeout(() => setIntroFading(true), 1900);
    const finishTimer = window.setTimeout(() => {
      const music = musicRef.current;
      if (music) rampVolume(music, MUSIC_FULL, 2.5);
      setPhase("briefing");
      setStep(0);
    }, 2700);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, [phase]);
  useEffect(() => {
    if (phase !== "writing") return;
    const fallbackTimer = window.setTimeout(() => setWordmarkComplete(true), 4200);
    return () => window.clearTimeout(fallbackTimer);
  }, [phase]);
  useEffect(() => {
    if (phase !== "writing" || !wordmarkComplete) return;
    const waitTimer = window.setTimeout(() => setWordmarkLogoVisible(true), 1000);
    return () => window.clearTimeout(waitTimer);
  }, [phase, wordmarkComplete]);
  useEffect(() => {
    if (phase !== "writing" || !wordmarkLogoVisible) return;
    const crossfadeTimer = window.setTimeout(() => setPhase("logo"), 900);
    return () => window.clearTimeout(crossfadeTimer);
  }, [phase, wordmarkLogoVisible]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const voiceRecognitionRef = useRef<VoiceRecognition | null>(null);
  const voiceBaseValueRef = useRef("");
  const voiceTranscriptRef = useRef("");
  const done = step >= QUESTIONS.length;
  useEffect(() => {
    if (!done || phase !== "briefing") return;
    const timer = window.setTimeout(() => {
      landingTimerRef.current = null;
      revealLanding();
    }, 2000);
    landingTimerRef.current = timer;
    return () => {
      window.clearTimeout(timer);
      if (landingTimerRef.current === timer) landingTimerRef.current = null;
    };
  }, [done, phase]);
  stepRef.current = step;
  const cur = QUESTIONS[step];

  const playAnswerReply = () => {
    if (questionAudioActiveRef.current || !pendingReplyUrlRef.current) return;
    const audio = answerReplyRef.current;
    if (!audio) return;
    const url = pendingReplyUrlRef.current;
    pendingReplyUrlRef.current = null;
    audio.src = url;
    audio.play().catch(() => {
      URL.revokeObjectURL(url);
    });
    audio.onended = () => URL.revokeObjectURL(url);
  };

  const requestAnswerReply = async (question: string, answer: string) => {
    try {
      const response = await fetch("/api/briefing/respond", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: question.replaceAll("**", ""), answer }),
      });
      if (!response.ok) return;
      const audio = await response.blob();
      const url = URL.createObjectURL(audio);
      if (pendingReplyUrlRef.current) URL.revokeObjectURL(pendingReplyUrlRef.current);
      pendingReplyUrlRef.current = url;
      playAnswerReply();
    } catch {
      // The submitted answer is saved even if an audio provider is unavailable.
    }
  };

  const go = (next: number) => {
    changingStepRef.current = true;
    voiceModeRef.current = false;
    voiceRecognitionRef.current?.stop();
    setLeaving(true);
    setTimeout(() => {
      setStep(next);
      setValue(QUESTIONS[next] ? answers[QUESTIONS[next].id] ?? "" : "");
      voiceBaseValueRef.current = QUESTIONS[next] ? answers[QUESTIONS[next].id] ?? "" : "";
      changingStepRef.current = false;
      setLeaving(false);
    }, 450);
  };

  const submit = (v = value) => {
    if (!cur || !v.trim()) return;
    window.setTimeout(() => void requestAnswerReply(cur.q, v.trim()), 460);
    voiceModeRef.current = false;
    voiceRecognitionRef.current?.stop();
    setAnswers((a) => ({ ...a, [cur.id]: v.trim() }));
    go(step + 1);
  };

  useEffect(() => {
    return () => {
      voiceModeRef.current = false;
      voiceRecognitionRef.current?.stop();
      if (landingTimerRef.current !== null) window.clearTimeout(landingTimerRef.current);
    };
  }, []);

  const toggleBackgroundMusic = async () => {
    const audio = musicRef.current;
    if (!audio) return;
    if (audio.paused) {
      try {
        await audio.play();
        setMusicPlaying(true);
      } catch {
        setMusicPlaying(false);
      }
    } else {
      audio.pause();
      setMusicPlaying(false);
    }
  };

  const stopVoiceRecognition = () => {
    voiceModeRef.current = false;
    setVoiceMode(false);
    const recognition = voiceRecognitionRef.current;
    if (recognition) {
      setVoiceStatus("Finalizando sua resposta…");
      recognition.stop();
    } else {
      setIsListening(false);
    }
  };

  const startVoiceRecognition = () => {
    if (voiceRecognitionRef.current || changingStepRef.current) return;
    const browserWindow = window as WindowWithVoiceRecognition;
    const Recognition = browserWindow.SpeechRecognition ?? browserWindow.webkitSpeechRecognition;
    if (!Recognition) {
      voiceModeRef.current = false;
      setVoiceMode(false);
      setVoiceStatus("Este navegador não oferece ditado ao vivo. Use o Chrome ou digite sua resposta.");
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.lang = "pt-BR";
      recognition.continuous = true;
      recognition.interimResults = true;
      const question = QUESTIONS[stepRef.current];
      voiceBaseValueRef.current = question?.options ? "" : value.trim();
      voiceTranscriptRef.current = "";
      recognition.onresult = (event) => {
        const segments: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const transcript = event.results[i]?.[0]?.transcript?.trim();
          if (transcript) segments.push(transcript);
        }
        voiceTranscriptRef.current = segments.join(" ").trim();
        if (voiceTranscriptRef.current) setVoiceStatus("Solte para preencher a resposta.");
      };
      recognition.onerror = () => {
        voiceModeRef.current = false;
        setVoiceMode(false);
        setIsListening(false);
        setVoiceStatus("Não foi possível reconhecer a fala. Segure para tentar novamente.");
      };
      recognition.onend = () => {
        voiceRecognitionRef.current = null;
        setIsListening(false);
        voiceModeRef.current = false;
        setVoiceMode(false);

        const transcript = [voiceBaseValueRef.current, voiceTranscriptRef.current]
          .filter(Boolean)
          .join(" ")
          .trim();
        const activeQuestion = QUESTIONS[stepRef.current];
        if (transcript && activeQuestion) {
          setVoiceStatus("Interpretando sua resposta…");
          void fetch("/api/briefing/interpret", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ question: activeQuestion.q.replaceAll("**", ""), options: activeQuestion.options ?? [], answer: transcript }),
          }).then(async (response) => {
            const result = response.ok ? await response.json() as { answer?: string } : null;
            const interpreted = result?.answer?.trim() || transcript;
            if (stepRef.current !== QUESTIONS.indexOf(activeQuestion)) return;
            if (activeQuestion.options) setAnswers((current) => ({ ...current, [activeQuestion.id]: interpreted }));
            else setValue(interpreted);
            setVoiceStatus("Resposta preenchida. Revise antes de continuar.");
          }).catch(() => {
            if (activeQuestion.options) setAnswers((current) => ({ ...current, [activeQuestion.id]: transcript }));
            else setValue(transcript);
            setVoiceStatus("Resposta preenchida. Revise antes de continuar.");
          });
        } else if (!changingStepRef.current) {
          setVoiceStatus("Nenhuma fala reconhecida. Segure para tentar novamente.");
        }
      };

      voiceRecognitionRef.current = recognition;
      recognition.start();
      voiceModeRef.current = true;
      setVoiceMode(true);
      setIsListening(true);
      setVoiceStatus("Ouvindo… solte para preencher a resposta.");
    } catch {
      voiceRecognitionRef.current = null;
      voiceModeRef.current = false;
      setVoiceMode(false);
      setIsListening(false);
      setVoiceStatus("Não foi possível iniciar o microfone. Confira a permissão do navegador.");
    }
  };

  const replayQuestionNarration = () => {
    const audio = questionNarrationRef.current;
    const source = done ? COMPLETION_AUDIO_URL : cur ? QUESTION_AUDIO_URLS[step] : null;
    if (!audio || !source) return;

    voiceModeRef.current = false;
    setVoiceMode(false);
    voiceRecognitionRef.current?.stop();
    voiceRecognitionRef.current = null;
    setIsListening(false);
    const music = musicRef.current;
    if (music && !music.paused) rampVolume(music, MUSIC_DUCKED, 0.6);
    audio.src = source ?? "";
    audio.currentTime = 0;
    audio.play().catch(() => {
      if (music && !music.paused) rampVolume(music, MUSIC_FULL, 0.6);
    });
  };


  useEffect(() => {
    const audio = questionNarrationRef.current;
    if (!audio) return;

    const music = musicRef.current;
    if (phase !== "briefing" || (!cur && !done)) {
      const wasDucking = questionAudioActiveRef.current;
      audio.pause();
      questionAudioActiveRef.current = false;
      audio.removeAttribute("src");
      // Only lift the bed back up if this question's voice had ducked it; the
      // intro narration owns its own level and must stay under the voice.
      if (wasDucking && music && !music.paused) rampVolume(music, MUSIC_FULL, 0.8);
      return;
    }

    const source = done ? COMPLETION_AUDIO_URL : QUESTION_AUDIO_URLS[step];
    const onEnded = () => {
      questionAudioActiveRef.current = false;
      if (music && !music.paused) rampVolume(music, MUSIC_FULL, 1);
      playAnswerReply();
    };

    questionAudioActiveRef.current = true;
    audio.onended = onEnded;
    audio.src = source ?? "";
    audio.currentTime = 0;
    if (music && !music.paused) rampVolume(music, MUSIC_DUCKED, 0.6);
    audio.play().catch(() => {
      if (music && !music.paused) rampVolume(music, MUSIC_FULL, 0.6);
    });

    return () => {
      audio.pause();
      audio.onended = null;
      questionAudioActiveRef.current = false;
    };
  }, [phase, step]);

  useEffect(() => {
    if (step !== -1 || showIntro) return;
    const h = (e: KeyboardEvent) => e.key === "Enter" && go(0);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const progress = done ? 100 : Math.max(0, (step / QUESTIONS.length) * 100);

  return (
    <main className={`relative min-h-dvh w-full bg-background font-sans text-foreground ${landingVisible ? "overflow-visible" : "overflow-hidden"}`}>
      <style>{`@keyframes africaTypewriterCaret { 50% { opacity: 0; } } .africa-typewriter-caret { display: inline-block; width: .065em; height: .82em; margin-left: .08em; vertical-align: -.04em; background: currentColor; animation: africaTypewriterCaret .85s steps(2, start) infinite; } @media (prefers-reduced-motion: reduce) { .africa-typewriter-caret { animation: none; } }`}</style>
      <SiteVideoBackdrop
        urls={phase === "briefing" ? heroVideoUrls : introVideoUrls}
        active={phase === "narrating" || phase === "writing" || phase === "logo" || (phase === "briefing" && !landingVisible)}
        opacity={phase === "briefing" && !landingVisible ? 0.9 : 1}
      />
      <audio ref={musicRef} src={backgroundTrack} loop preload="none" onPlay={() => setMusicPlaying(true)} onPause={() => setMusicPlaying(false)} />
      <audio ref={narrationRef} src={narrationUrl} preload="auto" />
      <audio ref={questionNarrationRef} preload="none" />
      <audio ref={answerReplyRef} preload="none" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/90 via-background/12 to-background/20" />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 90% 55% at 50% 50%, rgba(0,0,0,0.26), transparent 72%)" }} />
      {phase === "narrating" && (
        <Narration
          audioRef={narrationRef}
          onVoiceEnd={() => {
            const music = musicRef.current;
            if (music && !music.paused) rampVolume(music, MUSIC_FULL, 1.8);
          }}
          onDone={() => setPhase("writing")}
        />
      )}
      {phase === "writing" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/10 px-4 text-white">
          <DrawLineText
            role="img"
            aria-label="AFRICA"
            text="AFRICA"
            className={`w-[min(88vw,1024px)] font-display font-semibold transition-opacity duration-900 ease-in-out ${wordmarkLogoVisible ? "opacity-0" : "opacity-100"}`}
            fontSize={160}
            strokeWidth={1.7}
            letterSpacing={4}
            wordSpacing={18}
            color="#ffffff"
            oneByOne={false}
            aria-hidden={wordmarkLogoVisible}
            onDrawComplete={finishWordmark}
          />
          <img
            src={introLogo}
            alt="Logo oficial da Agência AFRICA"
            aria-hidden={!wordmarkLogoVisible}
            fetchPriority="high"
            decoding="async"
            className={`absolute h-[min(76svh,680px)] w-auto max-w-[82vw] object-contain transition-opacity duration-900 ease-in-out ${wordmarkLogoVisible ? "opacity-100" : "opacity-0"}`}
          />
        </div>
      )}
      {phase === "logo" && (
        <div aria-hidden="true" className={`fixed inset-0 z-50 flex items-center justify-center bg-black/10 transition-opacity duration-1000 ease-in-out ${introFading ? "opacity-0" : "opacity-100"}`}>
          <img
            src={introLogo}
            alt="Logo oficial da Agência AFRICA"
            fetchPriority="high"
            decoding="async"
            className="h-[min(76svh,680px)] w-auto max-w-[82vw] object-contain"
          />
        </div>
      )}
      {phase === "start" && (
        <div className={`fixed inset-0 z-[70] flex flex-col items-center justify-center gap-8 bg-background/65 px-5 text-center transition-opacity duration-700 sm:gap-10 ${introFading ? "pointer-events-none opacity-0" : "opacity-100"}`}>
          <div className="h-[min(68svh,620px)] w-[min(88vw,349px)] overflow-hidden">
            <img src={introLogo} alt="Agência AFRICA" fetchPriority="high" decoding="async" className="h-full w-full scale-150 object-contain" />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            <Button
              type="button"
              onClick={beginIntro}
              variant="ghost"
              className="group h-12 gap-3 rounded-none border-b border-foreground/30 px-1 font-display text-sm font-light uppercase tracking-[0.26em] text-foreground hover:bg-transparent hover:text-primary"
            >
              Iniciar
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current transition-transform duration-300 group-hover:translate-x-0.5"><path d="M8 5v14l11-7z" /></svg>
            </Button>
            <Button
              type="button"
              onClick={() => { setIntroFading(true); revealLanding(); }}
              variant="ghost"
              className="group h-12 gap-2 rounded-none border-b border-foreground/20 px-1 font-display text-xs font-light uppercase tracking-[0.2em] text-foreground/55 hover:bg-transparent hover:text-primary"
            >
              Pular briefing
              <span aria-hidden="true" className="text-foreground/35 transition-transform duration-300 group-hover:translate-x-0.5">→</span>
            </Button>
          </div>
        </div>
      )}
      {phase !== "start" && showIntro && !musicPlaying && (
        <button
          type="button"
          onClick={toggleBackgroundMusic}
          aria-label="Ativar trilha de fundo"
          className="fixed right-6 top-6 z-[60] inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/35 px-4 py-2.5 text-sm text-white backdrop-blur transition hover:bg-black/55"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M8 5v14l11-7z" /></svg>
          Ativar áudio
        </button>
      )}

      <div className="absolute inset-x-0 top-0 z-20 h-1 bg-foreground/10">
        <div className="h-full bg-primary transition-all duration-700 ease-out" style={{ width: `${progress}%` }} />
      </div>

      <header className={`absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 pt-6 transition-opacity duration-500 sm:px-10 ${showIntro ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        <img src={logo} alt="AFRICA" fetchPriority="high" decoding="async" className="h-[90px] w-auto sm:h-[108px]" />
        <div className="flex items-center gap-4">
          {step >= 0 && !done && (
            <span className="font-display text-sm font-light tracking-[0.25em] text-muted-foreground">
              {String(step + 1).padStart(2, "0")} / {QUESTIONS.length}
            </span>
          )}
          <button type="button" onClick={toggleBackgroundMusic} aria-label={musicPlaying ? "Pausar trilha de fundo" : "Reproduzir trilha de fundo"} title={musicPlaying ? "Pausar trilha" : "Reproduzir trilha"} className="grid h-10 w-10 place-items-center rounded-full border border-border/70 bg-background/30 text-foreground backdrop-blur transition hover:border-primary hover:text-primary">
            {musicPlaying ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M7 5h4v14H7zm6 0h4v14h-4z" /></svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M8 5v14l11-7z" /></svg>
            )}
          </button>
        </div>
      </header>

      <section key={step} className={`relative z-10 flex min-h-dvh items-center px-6 py-28 sm:px-16 ${leaving ? "step-out" : "step-in"}`}>
        <div className="mx-auto w-full max-w-3xl">
          {step === -1 && (
            <div>
              <p className="mb-4 font-display text-sm font-light uppercase tracking-[0.3em] text-primary">Briefing</p>
              <h1 className="text-balance font-display text-4xl font-extralight leading-[1.06] tracking-[-0.03em] sm:text-7xl">
                <Em text="Vamos construir sua **próxima campanha**." />
              </h1>
              <p className="mt-6 max-w-xl font-light text-lg text-muted-foreground">
                {QUESTIONS.length} perguntas rápidas. Leva cerca de 3 minutos.
              </p>
              <button onClick={() => go(0)} className="mt-10 rounded-full bg-primary px-8 py-4 font-display font-bold text-primary-foreground transition hover:scale-105">
                Começar →
              </button>
              <p className="mt-4 hidden font-light text-sm text-muted-foreground sm:block">ou pressione <b className="font-bold">Enter ↵</b></p>
            </div>
          )}

          {cur && (
            <div>
              <div className="mb-3 flex items-center gap-3">
                <p className="font-display text-sm font-light text-primary">{step + 1} →</p>
                <button
                  type="button"
                  onClick={replayQuestionNarration}
                  aria-label="Ouvir a pergunta novamente"
                  title="Ouvir a pergunta novamente"
                  className="grid h-8 w-8 place-items-center rounded-full border border-border/70 bg-background/30 text-foreground/80 backdrop-blur transition hover:border-primary hover:text-primary"
                >
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zm-2.5-9v2.06a7 7 0 0 1 0 13.88V21a9 9 0 0 0 0-18z" /></svg>
                </button>
              </div>
              <h2 className="text-balance font-display text-4xl font-extralight leading-[1.04] tracking-[-0.025em] sm:text-7xl"><Em text={cur.q} /></h2>
              {cur.hint && <p className="mt-3 font-light text-lg text-muted-foreground">{cur.hint}</p>}

              {cur.options ? (
                <>
                <div className="mt-10 grid gap-3 sm:grid-cols-2">
                  {cur.options.map((o, i) => (
                    <button
                      key={o}
                      onClick={() => submit(o)}
                      className={`step-in flex items-center gap-4 rounded-xl border border-border bg-background/40 px-5 py-4 text-left backdrop-blur transition hover:border-primary hover:bg-primary/10 ${answers[cur.id] === o ? "border-primary" : ""}`}
                      style={{ animationDelay: `${150 + i * 60}ms` }}
                    >
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-primary/60 font-display text-xs font-bold text-primary">{String.fromCharCode(65 + i)}</span>
                      <span className="min-w-0 font-light">{o}</span>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button type="button" onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); startVoiceRecognition(); }} onPointerUp={stopVoiceRecognition} onPointerCancel={stopVoiceRecognition} onKeyDown={(event) => { if ((event.key === " " || event.key === "Enter") && !event.repeat) { event.preventDefault(); startVoiceRecognition(); } }} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); stopVoiceRecognition(); } }} aria-label={isListening ? "Ouvindo, solte para preencher" : "Segure para falar"} title={isListening ? "Ouvindo, solte para preencher" : "Segure para falar"} className={`inline-flex items-center gap-2 touch-none select-none rounded-full border px-4 py-3 font-display text-sm transition ${voiceMode ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:border-primary hover:text-primary"}`}>
                    <span aria-hidden="true">🎙</span><span>{isListening ? "Ouvindo… solte para preencher" : "Segure para falar"}</span>
                  </button>
                  <span className="font-light text-sm text-muted-foreground" aria-live="polite">{answers[cur.id] || "Escolha uma opção ou segure para falar."}</span>
                </div>
                </>
              ) : (
                <div className="mt-10">
                  <OrbAnswerInput key={cur.id} value={value} onChange={setValue} onSubmit={(text) => submit(text)} inputRef={inputRef} />
                  <div className="mt-6 flex flex-wrap items-center gap-3">

                    <button
                      type="button"
                      onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); startVoiceRecognition(); }} onPointerUp={stopVoiceRecognition} onPointerCancel={stopVoiceRecognition} onKeyDown={(event) => { if ((event.key === " " || event.key === "Enter") && !event.repeat) { event.preventDefault(); startVoiceRecognition(); } }} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); stopVoiceRecognition(); } }}
                      aria-label={isListening ? "Ouvindo, solte para preencher" : "Segure para falar"}
                      title={isListening ? "Ouvindo, solte para preencher" : "Segure para falar"}
                      className={`inline-flex items-center gap-2 touch-none select-none rounded-full border px-4 py-3 font-display text-sm transition ${voiceMode ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:border-primary hover:text-primary"}`}
                    >
                      {voiceMode ? (
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M7 7h10v10H7z" /></svg>
                      ) : (
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a1 1 0 1 0-2 0 3 3 0 0 1-6 0 1 1 0 1 0-2 0 5 5 0 0 0 4 4.9V19H8a1 1 0 1 0 0 2h8a1 1 0 1 0 0-2h-3v-3.1a5 5 0 0 0 4-4.9Z" /></svg>
                      )}
                      <span>{isListening ? "Ouvindo… solte para preencher" : "Segure para falar"}</span>
                    </button>
                    <span className="hidden font-light text-sm text-muted-foreground sm:inline">
                      Enter ↵ {cur.long && "· Shift+Enter nova linha"}
                    </span>
                  </div>
                  <p className="mt-3 min-h-5 font-light text-xs text-muted-foreground" aria-live="polite">
                    {voiceStatus || (voiceMode ? "Segure o botão para falar; ao soltar, a resposta será preenchida." : "Segure o botão para falar e solte para preencher a resposta.")}
                  </p>
                </div>
              )}

              {step > 0 && (
                <button onClick={() => go(step - 1)} className="mt-10 font-light text-sm text-muted-foreground transition hover:text-foreground">
                  ← Voltar
                </button>
              )}
            </div>
          )}

          {done && (
            <div>
              <p className="mb-4 font-display text-sm font-light uppercase tracking-[0.3em] text-primary">Recebido</p>
              <h2 className="text-balance font-display text-5xl font-extralight leading-[1.02] tracking-[-0.03em] sm:text-7xl">
                <Em text={`Obrigado${answers["nome"] ? `, **${(answers["nome"].split(" ")[0] ?? "").replace(/\*/g, "")}**` : ""}!`} />
              </h2>
              <p className="mt-6 max-w-xl font-light text-lg text-muted-foreground">
                Nosso time vai analisar seu briefing e entrar em contato em breve.
              </p>
              <button
                type="button"
                onClick={replayQuestionNarration}
                aria-label="Ouvir a mensagem de conclusão novamente"
                title="Ouvir a mensagem de conclusão novamente"
                className="mt-6 inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/30 px-4 py-3 text-sm text-foreground/80 backdrop-blur transition hover:border-primary hover:text-primary"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.05A4.5 4.5 0 0 0 16.5 12zm-2.5-9v2.06a7 7 0 0 1 0 13.88V21a9 9 0 0 0 0-18z" /></svg>
                Ouvir mensagem novamente
              </button>
            </div>
          )}
        </div>
      </section>

      <footer className={`fixed inset-x-0 bottom-0 z-30 border-t-0 bg-transparent px-4 pb-5 transition-opacity duration-500 ${showIntro ? "pointer-events-none opacity-0" : "opacity-100"}`}>
        {/* Scrim: the marks sit over live video, so they need their own dark base. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/90 via-black/55 to-transparent" />
        <InfiniteSlider
          gap={40}
          duration={54}
          durationOnHover={180}
          reverse
          className="relative mx-auto w-full max-w-[860px] [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent)] lg:max-w-[1180px]"
        >
          {PARTNER_LOGOS.map((partner) => (
            <img
              key={partner.src}
              src={partner.src}
              alt={partner.name}
              loading="lazy"
              decoding="async"
              className="africa-partner-logo h-16 w-auto max-w-[180px] shrink-0 object-contain opacity-90 transition duration-300 hover:opacity-100 sm:h-[4.5rem] lg:h-20"
            />
          ))}
        </InfiniteSlider>
      </footer>
          <div
        data-landing-scroll
        aria-hidden={!landingVisible}
        className={`fixed inset-0 z-[80] overflow-y-auto bg-black transition-opacity duration-1000 ease-out ${landingVisible ? (landingFadeIn ? "opacity-100" : "opacity-0") : "pointer-events-none opacity-0"}`}
      >
        {landingVisible && <CinematicScrol videoUrls={heroVideoUrls} logoUrl={logo} />}
      </div>
      <Preloader />
</main>
  );
}

/* Types the heading in while preserving its bold-marked segments. */
function Em({ text }: { text: string }) {
  const segments = text.split("**");
  const plainText = segments.join("");
  const totalCharacters = Array.from(plainText).length;
  const [localVisibleCharacters, setLocalVisibleCharacters] = useState(0);
  const visibleCharacters = localVisibleCharacters;

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setLocalVisibleCharacters(totalCharacters);
      return;
    }

    setLocalVisibleCharacters(0);
    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setLocalVisibleCharacters(count);
      if (count >= totalCharacters) window.clearInterval(timer);
    }, 16);
    return () => window.clearInterval(timer);
  }, [text, totalCharacters]);

  let previousCharacters = 0;
  const typedSegments = segments.map((part, index) => {
    const characters = Array.from(part);
    const shown = characters.slice(0, Math.max(0, visibleCharacters - previousCharacters)).join("");
    previousCharacters += characters.length;
    return index % 2 === 1
      ? <b key={index} className="font-bold whitespace-nowrap">{shown}</b>
      : <span key={index}>{shown}</span>;
  });

  return (
    <>
      <span className="sr-only">{plainText}</span>
      <span aria-hidden="true">
        {typedSegments}
        {visibleCharacters < totalCharacters && <span className="africa-typewriter-caret" />}
      </span>
    </>
  );
}

/* Voice-over intro: reveals each word on its audio cue and lets the phrase settle in. */
function Narration({
  audioRef,
  onDone,
  onVoiceEnd,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  onDone: () => void;
  onVoiceEnd?: () => void;
}) {
  const [frame, setFrame] = useState(() => getNarrationFrame(0));
  const [blocked, setBlocked] = useState(false);
  const [fading, setFading] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const doneRef = useRef(false);
  const blockedRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const onVoiceEndRef = useRef(onVoiceEnd);
  onVoiceEndRef.current = onVoiceEnd;

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let fallbackTimer = 0;
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      window.clearTimeout(fallbackTimer);
      // The bed comes back up the moment the voice stops, not when the intro
      // finally hands over to the wordmark.
      onVoiceEndRef.current?.();
      setFrame(getNarrationFrame(Number.MAX_SAFE_INTEGER));
      setFading(true);
      window.setTimeout(() => onDoneRef.current(), 800);
    };
    audio.addEventListener("ended", finish);
    audio.addEventListener("error", finish);
    // The narration is about 31 seconds; never leave the intro blocking the
    // briefing if the stream stalls and the browser never emits `ended`.
    fallbackTimer = window.setTimeout(finish, 45_000);

    // Audio is the master clock: bound interpolation to avoid accumulating
    // drift, and freeze text when playback pauses or buffers.
    let raf = 0;
    let lastAudio = -1;
    let lastWall = 0;
    let lastFrameKey = "";
    const beganAt = performance.now();
    const tick = (now: number) => {
      let time = audio.currentTime;
      if (audio.paused || audio.readyState < 3) {
        lastAudio = time;
        lastWall = now;
      } else if (time !== lastAudio) {
        lastAudio = time;
        lastWall = now;
      } else {
        time = lastAudio + Math.min(0.08, (now - lastWall) / 1000) * audio.playbackRate;
      }
      // Word slots can be 30ms apart, so every frame can carry a new reveal.
      const nextFrame = getNarrationFrame(time);
      const frameKey = `${nextFrame.phraseIndex}::${nextFrame.words.map((word) => word.progress.toFixed(3)).join(",")}`;
      if (frameKey !== lastFrameKey) {
        lastFrameKey = frameKey;
        setFrame(nextFrame);
      }
      // Safety net: if the voice-over never actually started, offer a retry.
      const silent = audio.paused && performance.now() - beganAt > 2500;
      if (silent !== blockedRef.current) {
        blockedRef.current = silent;
        setBlocked(silent);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallbackTimer);
      audio.removeEventListener("ended", finish);
      audio.removeEventListener("error", finish);
    };
  }, []);

  const start = () => {
    audioRef.current?.play().then(() => setBlocked(false)).catch(() => {});
  };

  const { fullText, words } = frame;
  const activeIndex = words.reduce((last, word, index) => (word.progress > 0.25 ? index : last), -1);

  return (
    <div className={`fixed inset-0 z-[55] flex flex-col items-center justify-center gap-8 bg-black/45 px-6 transition-opacity duration-700 ${fading ? "opacity-0" : "opacity-100"}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 72% 52% at 50% 50%, rgba(0,0,0,0.5), transparent 74%)" }} />
      {blocked ? (
        <button type="button" onClick={start} className="relative rounded-full border border-white/35 bg-white/10 px-7 py-3 font-display text-sm uppercase tracking-[0.22em] text-white backdrop-blur transition hover:bg-white/20">
          Toque para continuar
        </button>
      ) : (
        <>
          <p aria-live="polite" className="africa-narration relative max-w-[min(92vw,52rem)] text-center">
            <span className="sr-only">{fullText}</span>
            <span key={frame.phraseIndex} aria-hidden="true" className="africa-narration-phrase">
              {words.map((word, index) => {
                // Light each word over a short, fixed window from its cue instead of
                // over its whole slot: trailing words inherit the pause that follows
                // the phrase, which used to make the last word pop in early.
                const slot = Math.max(0.08, word.end - word.start);
                const fade = Math.min(0.4, slot);
                const reveal = Math.min(1, Math.max(0, (word.progress * slot) / fade));
                const eased = reducedMotion ? 1 : reveal * reveal * (3 - 2 * reveal);
                const emphasized = NARRATION_EMPHASIS[frame.phraseIndex]?.includes(index) ?? false;
                return (
                  <Fragment key={`${word.word}-${index}`}>
                    <span
                      className={emphasized ? "africa-narration-word africa-narration-word--accent" : "africa-narration-word"}
                      style={
                        reducedMotion
                          ? { opacity: word.progress > 0 ? 1 : 0 }
                          : { opacity: word.progress > 0 ? eased : 0, transform: `translate3d(0, ${((1 - eased) * 0.1).toFixed(3)}em, 0)` }
                      }
                    >
                      {word.word}
                      {index === activeIndex && <span aria-hidden="true" className="africa-narration-caret" />}
                    </span>
                    {index < words.length - 1 ? " " : null}
                  </Fragment>
                );
              })}
            </span>
          </p>
          <div aria-hidden="true" className="relative h-px w-[min(62vw,18rem)] overflow-hidden rounded-full bg-white/20">
            <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(frame.progress * 1000) / 10}%` }} />
          </div>
        </>
      )}
      <button type="button" onClick={() => { audioRef.current?.pause(); if (!doneRef.current) { doneRef.current = true; setFading(true); window.setTimeout(() => onDoneRef.current(), 800); } }} className="absolute bottom-8 right-6 font-display text-xs uppercase tracking-[0.22em] text-white/55 transition hover:text-white">
        Pular intro →
      </button>
    </div>
  );
}
