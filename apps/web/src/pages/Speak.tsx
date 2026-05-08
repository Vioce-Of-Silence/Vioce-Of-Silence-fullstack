import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGloveStore } from '@/stores/useGloveStore';
import { predictGloveLetter, detectFistGesture, isNeutralPose, countFistFingers, pushMajorityVote } from '@/lib/glove-logic';
import { apiRequest } from '@/lib/api';
import type { SpeakResponse, GestureResponse } from '@/lib/types';
import { GLOVE_CONFIG } from '@/config/glove-config';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { Mic, MicOff, RefreshCcw, Hand, Volume2, Loader2, CheckCircle2, Zap, Trash2 } from 'lucide-react';
import SensorDisplay from '@/components/glove/SensorDisplay';
import GloveGuide from '@/components/glove/GloveGuide';
import { ScrollContainer } from '@/components/ScrollContainer';
import { getNormalizedSensors } from '@/lib/glove-logic';
import { speakWithElevenLabs } from '@/lib/elevenlabs-tts';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type SpeakState = 'idle' | 'correcting' | 'speaking' | 'done';

// ─────────────────────────────────────────────────────────────────────────────
// Fist Progress Ring — SVG arc that fills as the user holds the fist
// ─────────────────────────────────────────────────────────────────────────────

const RING_R             = 72;
const RING_STROKE        = 6;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_R;

interface FistRingProps {
    /** 0–1 hold progress */
    progress: number;
    /** How many of the 5 fingers are above the fist threshold */
    fingersActive: number;
}

const FistRing = ({ progress, fingersActive }: FistRingProps) => {
    const dashoffset = RING_CIRCUMFERENCE * (1 - progress);
    // Colour gradient: amber → primary as fist completes
    const hue    = 185 + (fingersActive / 5) * 0;  // stays cyan
    const colour = fingersActive === 5
        ? 'hsl(185 100% 50%)'      // full cyan when all 5 locked
        : `hsl(38 92% ${50 + fingersActive * 6}%)`; // amber otherwise

    return (
        <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 160 160"
            style={{ position: 'absolute', top: 0, left: 0, transform: 'rotate(-90deg)' }}
        >
            {/* Track ring */}
            <circle
                cx={80} cy={80} r={RING_R}
                fill="none"
                stroke="hsl(185 100% 50% / 0.1)"
                strokeWidth={RING_STROKE}
            />
            {/* Progress arc */}
            <motion.circle
                cx={80} cy={80} r={RING_R}
                fill="none"
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                stroke={colour}
                strokeDasharray={RING_CIRCUMFERENCE}
                animate={{ strokeDashoffset: dashoffset, stroke: colour }}
                transition={{ duration: 0.04, ease: 'linear' }}
                style={{
                    filter: progress > 0.1
                        ? `drop-shadow(0 0 ${8 + fingersActive * 3}px ${colour})`
                        : 'none',
                }}
            />

            {/* Finger dots — 5 dots around the ring showing per-finger state */}
            {Array.from({ length: 5 }, (_, i) => {
                const angle  = (i / 5) * 2 * Math.PI; // evenly spaced
                const dotX   = 80 + RING_R * Math.cos(angle);
                const dotY   = 80 + RING_R * Math.sin(angle);
                const isOn   = i < fingersActive;
                return (
                    <motion.circle
                        key={i}
                        cx={dotX} cy={dotY} r={5}
                        fill={isOn ? colour : 'hsl(185 100% 50% / 0.12)'}
                        stroke={isOn ? 'none' : 'hsl(185 100% 50% / 0.25)'}
                        strokeWidth={1}
                        animate={{ fill: isOn ? colour : 'hsl(185 100% 50% / 0.12)' }}
                        transition={{ duration: 0.1 }}
                    />
                );
            })}
        </svg>
    );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

const Speak = () => {
    const {
        isCollecting,
        toggleCollecting,
        arduino1Data,
        arduino2Data,
        minValues,
        maxValues,
        ports,
        connect,
        resetCalibration,
    } = useGloveStore();

    // ── Sentence composition ──────────────────────────────────────────────────
    const [currentSentence,      setCurrentSentence]      = useState('');
    const [correctedPreview,     setCorrectedPreview]     = useState('');
    const [lastPredictedLetter,  setLastPredictedLetter]  = useState('');
    const [confidence,           setConfidence]           = useState(0);
    const [speakState,           setSpeakState]           = useState<SpeakState>('idle');
    const [lastSpokenCorrected,  setLastSpokenCorrected]  = useState('');

    // ── Fist gesture UI state ─────────────────────────────────────────────────
    const [fistProgress,   setFistProgress]   = useState(0);     // 0–1
    const [fistActive,     setFistActive]      = useState(false);
    const [fistFingerCount, setFistFingerCount] = useState(0);   // 0–5

    // ── Internal refs (never cause re-renders) ────────────────────────────────
    const fistStartTime      = useRef<number | null>(null);
    const fistCooldownUntil  = useRef<number>(0);
    const isSendingRef       = useRef(false);

    // Letter debounce: track when the currently-seen letter first appeared
    const letterHoldStart    = useRef<number | null>(null);
    const letterHoldCandidate = useRef<string | null>(null); // letter being debounced
    const correctionDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

    const {
        FIST_HOLD_MS,
        FIST_COOLDOWN_MS,
        FIST_MIN_CHARS,
        LETTER_DEBOUNCE_MS,
        MAX_CHARS,
    } = GLOVE_CONFIG.SPEAK;

    // ─────────────────────────────────────────────────────────────────────────
    // sendToBackend — the ONLY place speech is produced
    // Called exclusively from the fist gesture (or the manual Speak Now button)
    // ─────────────────────────────────────────────────────────────────────────
    const sendToBackend = useCallback(async (text: string) => {
        if (!text.trim() || isSendingRef.current) return;
        isSendingRef.current = true;

        const originalText = text.trim();

        // Clear UI immediately so user can start the next sentence
        setCurrentSentence('');
        setCorrectedPreview('');
        setLastPredictedLetter('');
        setFistProgress(0);
        setFistActive(false);
        setFistFingerCount(0);
        fistStartTime.current       = null;
        letterHoldStart.current     = null;
        letterHoldCandidate.current = null;

        setSpeakState('correcting');

        try {
            const res = await apiRequest<SpeakResponse>('/glove/speak', {
                method: 'POST',
                body: JSON.stringify({
                    text: originalText,
                    action: 'Text',
                    saveToChat: false,
                }),
            });

            const corrected = res.data?.correctedText ?? originalText;
            setLastSpokenCorrected(corrected);
            setSpeakState('speaking');

            if (res.data?.audio?.base64) {
                // Backend returned audio (ElevenLabs primary) — play it
                const audio = new Audio(`data:audio/mp3;base64,${res.data.audio.base64}`);
                audio.onended = () => setSpeakState('done');
                audio.onerror = () => {
                    // Backend audio failed to play — use direct ElevenLabs
                    speakWithElevenLabs(corrected).finally(() => setSpeakState('done'));
                };
                audio.play().catch(() => {
                    speakWithElevenLabs(corrected).finally(() => setSpeakState('done'));
                });
            } else {
                // No audio from backend — use direct ElevenLabs
                speakWithElevenLabs(corrected).finally(() => setSpeakState('done'));
            }
        } catch (err: any) {
            console.error('Speech error:', err);
            toast.error(`Speech failed: ${err.message}`);
            // Error fallback — still use ElevenLabs (which has its own fallback chain)
            speakWithElevenLabs(originalText).finally(() => setSpeakState('done'));
        } finally {
            isSendingRef.current = false;
            setTimeout(() => setSpeakState('idle'), 3000);
        }
    }, []);

    // ─────────────────────────────────────────────────────────────────────────
    // Live correction preview — fires after each SPACE gesture
    // ─────────────────────────────────────────────────────────────────────────
    const requestLiveCorrection = useCallback((sentence: string) => {
        if (!GLOVE_CONFIG.CORRECTION.SHOW_LIVE_PREVIEW) return;
        if (!sentence.trim()) return;

        if (correctionDebounce.current) clearTimeout(correctionDebounce.current);

        correctionDebounce.current = setTimeout(async () => {
            try {
                const words    = sentence.trim().split(' ');
                const lastWord = words[words.length - 1] ?? '';
                if (lastWord.length < GLOVE_CONFIG.CORRECTION.MIN_WORD_LENGTH) return;

                const res = await apiRequest<{
                    success: boolean;
                    data: { corrected: string; changed: boolean };
                }>('/glove/correct', {
                    method: 'POST',
                    body: JSON.stringify({ word: lastWord, sentence: sentence.trim() }),
                });

                if (res.data?.changed && res.data.corrected) {
                    setCorrectedPreview(res.data.corrected);
                }
            } catch {
                // Best-effort — ignore
            }
        }, GLOVE_CONFIG.CORRECTION.WORD_DEBOUNCE_MS);
    }, []);

    // ─────────────────────────────────────────────────────────────────────────
    // Core sensor processing effect
    // Runs every time sensor data changes while collecting
    // ─────────────────────────────────────────────────────────────────────────
    useEffect(() => {
        if (!isCollecting) return;

        const mergedData = [...arduino1Data, ...arduino2Data];
        if (mergedData.length < 7) return;

        const now = Date.now();

        // ── 1. Fist gesture (SPEAK trigger) ───────────────────────────────────
        // Physics: closed fist = ALL fingers BENT = ALL sensor values HIGH
        // detectFistGesture checks: all 5 sensors > FIST_HIGH (0.72)
        const isFist      = detectFistGesture(mergedData, minValues, maxValues);
        const fingerCount = countFistFingers(mergedData, minValues, maxValues);

        setFistFingerCount(fingerCount);

        if (isFist && now >= fistCooldownUntil.current) {
            // Cancel any in-progress letter debounce — fist takes priority
            letterHoldStart.current     = null;
            letterHoldCandidate.current = null;

            if (!fistStartTime.current) {
                // First frame of fist — start the hold timer
                fistStartTime.current = now;
                setFistActive(true);
                setFistProgress(0);
            } else {
                const elapsed  = now - fistStartTime.current;
                const progress = Math.min(elapsed / FIST_HOLD_MS, 1);
                setFistProgress(progress);

                if (
                    progress >= 1 &&
                    currentSentence.trim().length >= FIST_MIN_CHARS &&
                    !isSendingRef.current
                ) {
                    // Hold threshold reached — fire speech!
                    fistCooldownUntil.current = now + FIST_COOLDOWN_MS;
                    fistStartTime.current     = null;
                    setFistActive(false);
                    setFistProgress(0);
                    sendToBackend(currentSentence);
                }
            }

            // While fist is held, skip letter prediction entirely
            return;
        }

        // Fist released or in cooldown — reset fist UI
        if (fistStartTime.current !== null) {
            fistStartTime.current = null;
            setFistActive(false);
            setFistProgress(0);
        }

        // ── 2. Neutral pose detection ──────────────────────────────────────────
        // All sensors LOW → open palm / rest → allow same letter to be re-signed
        // isNeutralPose checks: all 5 sensors < NEUTRAL (0.22)
        const neutral = isNeutralPose(mergedData, minValues, maxValues);

        if (neutral) {
            if (lastPredictedLetter !== '') {
                setLastPredictedLetter('');
                setConfidence(0);
            }
            // Cancel any debounce in progress
            letterHoldStart.current     = null;
            letterHoldCandidate.current = null;
            return;
        }

        // ── 3. Letter prediction (only when NOT fist AND NOT neutral) ──────────
        // predictGloveLetter returns null when no single finger is active
        const rawResult = predictGloveLetter(mergedData, minValues, maxValues);

        if (!rawResult) {
            // In-between state (between letters) — cancel debounce & feed null to majority
            pushMajorityVote(null);
            letterHoldStart.current     = null;
            letterHoldCandidate.current = null;
            return;
        }

        // Only accept letters with sufficient confidence
        if (rawResult.confidence < GLOVE_CONFIG.MIN_LETTER_CONFIDENCE) {
            pushMajorityVote(null);
            letterHoldStart.current     = null;
            letterHoldCandidate.current = null;
            return;
        }

        // ── 3b. Majority voting — require N consecutive identical predictions ──
        // This filters out single-frame glitches before they even start debouncing.
        const votedLetter = pushMajorityVote(rawResult.letter);
        if (!votedLetter) {
            // Not enough consecutive identical votes yet — wait
            return;
        }

        // Use the voted letter for the rest of the pipeline
        const result = { letter: votedLetter, confidence: rawResult.confidence };

        // ── 4. Letter debounce ─────────────────────────────────────────────────
        // A letter is only accepted after the sensor reading has been STABLE
        // (same letter) for at least LETTER_DEBOUNCE_MS milliseconds.
        // This filters out electrical noise, glitches, and rapid sensor transitions.

        if (result.letter !== letterHoldCandidate.current) {
            // Different letter seen — reset the hold timer
            letterHoldCandidate.current = result.letter;
            letterHoldStart.current     = now;
            return;
        }

        // Same candidate letter — check if hold time has elapsed
        if (letterHoldStart.current === null) {
            letterHoldStart.current = now;
            return;
        }

        const heldFor = now - letterHoldStart.current;
        if (heldFor < LETTER_DEBOUNCE_MS) {
            // Not held long enough yet — wait
            return;
        }

        // ── 5. Accept the letter ───────────────────────────────────────────────
        // Only accept if it's different from the last accepted letter
        // (neutral pose between gestures is how you sign the same letter twice)
        if (result.letter === lastPredictedLetter) {
            return;
        }

        // Reset debounce for next letter
        letterHoldStart.current     = null;
        letterHoldCandidate.current = null;

        // Update display
        setLastPredictedLetter(result.letter);
        setConfidence(result.confidence);

        if (result.letter === 'UNDO') {
            setCurrentSentence(prev => prev.slice(0, -1));
            setCorrectedPreview('');
        } else if (result.letter === 'SPACE') {
            setCurrentSentence(prev => {
                const next = prev ? prev + ' ' : prev;
                requestLiveCorrection(next);
                return next;
            });
        } else {
            if (currentSentence.length < MAX_CHARS) {
                setCurrentSentence(prev => prev + result.letter);
                saveGestureToHistory(mergedData, result.letter, result.confidence);
            } else {
                toast.warning('Sentence is full — close your fist to speak, or UNDO to clear.');
            }
        }

    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [arduino1Data, arduino2Data, isCollecting]);

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    // speakLocal replaced by speakWithElevenLabs (imported from elevenlabs-tts.ts)
    // The ElevenLabs client handles its own fallback chain:
    //   1. ElevenLabs API (direct from browser)
    //   2. Backend /api/glove/speak
    //   3. Browser speechSynthesis (last resort)

    const saveGestureToHistory = async (sensors: number[], letter: string, conf: number) => {
        try {
            await apiRequest<GestureResponse>('/glove/process', {
                method: 'POST',
                body: JSON.stringify({
                    sensorData: { flexSensors: sensors },
                    letter,
                    confidence: conf,
                    isFrontendData: true,
                    isTrainingData: true,
                }),
            });
        } catch {
            // Non-critical — ignore silently
        }
    };

    const handleToggle = async () => {
        // Unlock AudioContext on the first user gesture (browser policy)
        try { const ac = new AudioContext(); await ac.resume(); } catch { /* ok */ }

        if (!isCollecting && ports.length < 2) {
            try {
                await connect();
            } catch (err: any) {
                const msg =
                    err.name === 'NotFoundError' ? 'No port selected — pick your Arduino port.' :
                    err.name === 'SecurityError'  ? 'Security error — use Chrome or Edge.' :
                    err.message || 'Connection failed';
                toast.error(msg);
                return;
            }
        }
        toggleCollecting();
    };

    const clearSentence = () => {
        setCurrentSentence('');
        setCorrectedPreview('');
        setLastPredictedLetter('');
        letterHoldStart.current     = null;
        letterHoldCandidate.current = null;
    };

    // ─────────────────────────────────────────────────────────────────────────
    // Derived state
    // ─────────────────────────────────────────────────────────────────────────
    const hasSentence      = currentSentence.trim().length > 0;
    const hasCorrection    = !!correctedPreview && correctedPreview !== currentSentence;
    const isBusy           = speakState === 'correcting' || speakState === 'speaking';
    const fistReadyToSpeak = fistActive && currentSentence.trim().length >= FIST_MIN_CHARS;
    const nearMax          = currentSentence.length >= MAX_CHARS * 0.85;

    // Per-sensor normalised values for the fist progress dots in the ring
    const mergedRaw  = [...arduino1Data, ...arduino2Data];
    const normValues = getNormalizedSensors(mergedRaw, minValues, maxValues);

    // ─────────────────────────────────────────────────────────────────────────
    // Render
    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen pt-24 pb-12 px-6 bg-background">
            <div className="max-w-6xl mx-auto space-y-12">
                <div className="flex flex-col lg:flex-row gap-12 items-start">

                    {/* ── Left Column ──────────────────────────────────────── */}
                    <div className="flex-1 space-y-10 w-full">

                        {/* Hero */}
                        <div className="text-center lg:text-left space-y-3">
                            <motion.h1
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="text-4xl md:text-6xl font-display font-bold text-gradient"
                            >
                                Voice of Silence
                            </motion.h1>
                            <p className="text-muted-foreground text-lg max-w-2xl">
                                Sign letters one at a time.&nbsp;
                                <span className="text-primary font-semibold">Close all fingers</span>&nbsp;
                                to speak instantly.
                            </p>
                        </div>

                        {/* ── HUD Circle ───────────────────────────────────── */}
                        <div className="relative flex items-center justify-center py-14">

                            {/* Ambient pulse rings */}
                            <AnimatePresence>
                                {isCollecting && !fistActive && (
                                    <>
                                        {[0, 1].map(i => (
                                            <motion.div
                                                key={i}
                                                className="absolute rounded-full border border-primary/15"
                                                style={{ width: 290 + i * 70, height: 290 + i * 70 }}
                                                initial={{ opacity: 0, scale: 0.85 }}
                                                animate={{ opacity: [0.15, 0], scale: [1, 1.25] }}
                                                transition={{
                                                    repeat: Infinity,
                                                    duration: 2.5,
                                                    delay: i * 1.1,
                                                    ease: 'easeOut',
                                                }}
                                            />
                                        ))}
                                    </>
                                )}
                            </AnimatePresence>

                            {/* Fist glow burst */}
                            <AnimatePresence>
                                {fistActive && (
                                    <motion.div
                                        key="fist-glow"
                                        className="absolute rounded-full blur-3xl"
                                        style={{
                                            width: 340, height: 340,
                                            background: fistFingerCount === 5
                                                ? 'radial-gradient(circle, hsl(185 100% 50% / 0.25), transparent 70%)'
                                                : 'radial-gradient(circle, hsl(38 92% 55% / 0.20), transparent 70%)',
                                        }}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: [0.5, 0.8, 0.5], scale: [1, 1.08, 1] }}
                                        exit={{ opacity: 0, scale: 0.8 }}
                                        transition={{ repeat: Infinity, duration: 0.7 }}
                                    />
                                )}
                            </AnimatePresence>

                            {/* Button + Ring wrapper */}
                            <div className="relative flex flex-col items-center gap-8">
                                <div className="relative" style={{ width: 160, height: 160 }}>

                                    {/* SVG fist-progress ring */}
                                    <AnimatePresence>
                                        {(fistActive || fistProgress > 0 || fistFingerCount > 0) && (
                                            <motion.div
                                                key="ring"
                                                className="absolute inset-0"
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0 }}
                                            >
                                                <FistRing
                                                    progress={fistProgress}
                                                    fingersActive={fistFingerCount}
                                                />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    {/* Main button */}
                                    <motion.div
                                        className="rounded-full overflow-hidden p-1 w-full h-full"
                                        style={{
                                            background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)), hsl(var(--accent)))',
                                        }}
                                        animate={isCollecting ? {
                                            boxShadow: fistReadyToSpeak
                                                ? ['0 0 60px hsl(185 100% 50% / 0.7)', '0 0 110px hsl(185 100% 50% / 1)', '0 0 60px hsl(185 100% 50% / 0.7)']
                                                : ['0 0 25px hsl(185 100% 50% / 0.2)', '0 0 50px hsl(185 100% 50% / 0.35)', '0 0 25px hsl(185 100% 50% / 0.2)'],
                                        } : {}}
                                        transition={{ repeat: Infinity, duration: fistReadyToSpeak ? 0.55 : 2 }}
                                    >
                                        <Button
                                            size="lg"
                                            variant={isCollecting ? 'destructive' : 'default'}
                                            className="rounded-full w-full h-full flex flex-col gap-2 border-4 border-background transition-all duration-300"
                                            onClick={handleToggle}
                                            disabled={isBusy}
                                        >
                                            {isBusy ? (
                                                <>
                                                    <Loader2 className="w-9 h-9 animate-spin" />
                                                    <span className="text-[8px] uppercase tracking-widest font-bold">
                                                        {speakState === 'correcting' ? 'Correcting' : 'Speaking'}
                                                    </span>
                                                </>
                                            ) : isCollecting ? (
                                                <>
                                                    <MicOff className="w-9 h-9" />
                                                    <span className="text-[8px] uppercase tracking-widest font-bold">Stop</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Mic className="w-9 h-9" />
                                                    <span className="text-[8px] uppercase tracking-widest font-bold">Launch</span>
                                                </>
                                            )}
                                        </Button>
                                    </motion.div>

                                    {/* Glove connection badges */}
                                    <div className="absolute -top-2 -right-14 flex flex-col gap-1">
                                        {['L', 'R'].map((label, i) => (
                                            <div
                                                key={label}
                                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border transition-all ${ports.length > i
                                                    ? 'bg-primary/20 border-primary text-primary'
                                                    : 'bg-muted/10 border-muted/30 text-muted-foreground'
                                                }`}
                                            >
                                                GLOVE {label}
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Status text */}
                                <div className="text-center space-y-1">
                                    <h3 className="text-lg font-semibold tracking-tight">
                                        {fistProgress >= 1      ? '✊ Speaking...' :
                                         fistActive             ? `✊ Hold — ${Math.round(fistProgress * 100)}%` :
                                         isBusy                 ? speakState === 'correcting' ? '🔄 Correcting...' : '🔊 Speaking...' :
                                         isCollecting           ? 'SIGNING ACTIVE' :
                                                                  'SYSTEM READY'}
                                    </h3>
                                    <p className="text-[11px] text-muted-foreground font-mono uppercase tracking-wider">
                                        {ports.length === 0 ? 'Connect glove to begin' :
                                         ports.length === 1 ? 'Waiting for second glove' :
                                         isCollecting       ? 'Bend ALL fingers to speak' :
                                                              'Tap Launch to start'}
                                    </p>
                                </div>

                                {/* Per-sensor fist indicators */}
                                <AnimatePresence>
                                    {isCollecting && (fistActive || fistFingerCount > 0) && (
                                        <motion.div
                                            key="finger-dots"
                                            initial={{ opacity: 0, y: 8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 8 }}
                                            className="flex items-center gap-2"
                                        >
                                            {Array.from({ length: 5 }, (_, i) => {
                                                const norm    = normValues[i] ?? 0;
                                                const isHigh  = norm > GLOVE_CONFIG.THRESHOLDS.FIST_ON;
                                                const pct     = Math.min(100, norm * 100);
                                                return (
                                                    <div key={i} className="flex flex-col items-center gap-1">
                                                        <div
                                                            className={`w-3 h-3 rounded-full border transition-all duration-150 ${
                                                                isHigh
                                                                    ? 'bg-primary border-primary shadow-[0_0_8px_hsl(var(--primary))]'
                                                                    : 'bg-muted/20 border-muted/40'
                                                            }`}
                                                        />
                                                        <span className="text-[7px] text-muted-foreground font-mono">
                                                            {pct.toFixed(0)}%
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                            <span className="text-[9px] text-muted-foreground ml-1">
                                                {fistFingerCount}/5
                                            </span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* ── Sentence HUD ──────────────────────────────────── */}
                        <AnimatePresence mode="wait">
                            {(hasSentence || isCollecting || speakState !== 'idle') && (
                                <motion.div
                                    key="hud"
                                    initial={{ opacity: 0, y: 24 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -24 }}
                                    className="relative rounded-[2rem] border border-primary/20 bg-card/30 backdrop-blur-xl overflow-hidden shadow-2xl"
                                >
                                    {/* Top accent */}
                                    <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent opacity-60" />

                                    <div className="p-8 space-y-6">

                                        {/* Last spoken result */}
                                        <AnimatePresence>
                                            {speakState === 'done' && lastSpokenCorrected && (
                                                <motion.div
                                                    key="done"
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="flex items-center gap-3 text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3"
                                                >
                                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                                    <span className="font-medium">Spoken:</span>
                                                    <span className="font-bold">{lastSpokenCorrected}</span>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* Raw composed text */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">
                                                    Composing
                                                </span>
                                                <div className="flex items-center gap-2">
                                                    {nearMax && (
                                                        <span className="text-[9px] text-amber-400 font-bold animate-pulse">
                                                            {currentSentence.length}/{MAX_CHARS}
                                                        </span>
                                                    )}
                                                    {isCollecting && hasSentence && (
                                                        <motion.span
                                                            animate={{ opacity: [1, 0, 1] }}
                                                            transition={{ repeat: Infinity, duration: 0.9 }}
                                                            className="inline-block w-0.5 h-4 bg-primary rounded-full"
                                                        />
                                                    )}
                                                </div>
                                            </div>

                                            <p
                                                className="text-4xl md:text-5xl font-display font-bold leading-tight tracking-tight min-h-[1.2em] text-right"
                                                dir="rtl"
                                                lang="ar"
                                            >
                                                {currentSentence || (
                                                    <span className="text-muted-foreground/25 italic text-2xl">
                                                        ابدأ الإشارة…
                                                    </span>
                                                )}
                                            </p>
                                        </div>

                                        {/* Live AI correction preview */}
                                        <AnimatePresence>
                                            {hasCorrection && !isBusy && (
                                                <motion.div
                                                    key="correction"
                                                    initial={{ opacity: 0, y: 8 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -8 }}
                                                    className="space-y-1.5"
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Zap className="w-3 h-3 text-amber-400" />
                                                        <span className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                                                            AI Correction Preview
                                                        </span>
                                                    </div>
                                                    <div
                                                        className="text-2xl md:text-3xl font-display font-semibold text-amber-300/90 text-right bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3"
                                                        dir="rtl"
                                                        lang="ar"
                                                    >
                                                        {correctedPreview}
                                                    </div>
                                                    <p className="text-[10px] text-muted-foreground text-right">
                                                        Applied automatically when you speak
                                                    </p>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* Correcting spinner */}
                                        <AnimatePresence>
                                            {speakState === 'correcting' && (
                                                <motion.div
                                                    key="correcting"
                                                    initial={{ opacity: 0 }}
                                                    animate={{ opacity: 1 }}
                                                    exit={{ opacity: 0 }}
                                                    className="flex items-center gap-3 text-sm text-primary"
                                                >
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                    <span>AI correcting & synthesising speech…</span>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>

                                        {/* Action buttons */}
                                        {hasSentence && !isBusy && (
                                            <div className="flex items-center gap-3 pt-1">
                                                {/* Manual speak */}
                                                <Button
                                                    variant="outline"
                                                    size="lg"
                                                    onClick={() => sendToBackend(currentSentence)}
                                                    className="flex-1 rounded-2xl border-primary/30 hover:bg-primary/15 bg-primary/5 py-6 group"
                                                >
                                                    <Volume2 className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
                                                    <span className="font-bold uppercase tracking-widest text-sm">Speak Now</span>
                                                </Button>

                                                {/* Clear */}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={clearSentence}
                                                    className="rounded-2xl hover:bg-destructive/10 hover:text-destructive w-14 h-14"
                                                    title="Clear sentence"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        )}

                                        {/* Status badge */}
                                        <div className="flex justify-center pt-1">
                                            <div className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-bold uppercase tracking-widest transition-all ${
                                                fistReadyToSpeak
                                                    ? 'bg-primary/25 border-primary text-primary animate-pulse'
                                                    : isCollecting
                                                    ? 'bg-primary/8 border-primary/20 text-primary/60'
                                                    : 'bg-muted/10 border-muted/20 text-muted-foreground'
                                            }`}>
                                                <Hand className="w-3 h-3" />
                                                {fistReadyToSpeak
                                                    ? '✊ Hold complete — release to abort or keep holding'
                                                    : fistActive
                                                    ? `✊ ${Math.round(fistProgress * 100)}% — keep holding`
                                                    : isCollecting
                                                    ? 'Bend ALL 5 fingers = speak'
                                                    : 'System standby'}
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {/* ── Right Column: Telemetry ───────────────────────────── */}
                    <div className="w-full lg:w-96 space-y-6">

                        {/* Active prediction card */}
                        <Card className="glass border-primary/10 overflow-hidden relative group">
                            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
                            <CardContent className="p-6 space-y-5">

                                <div className="flex justify-between items-center">
                                    <h3 className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
                                        Active Prediction
                                    </h3>
                                    <div className="flex gap-1">
                                        {[0, 1, 2].map(i => (
                                            <div
                                                key={i}
                                                className={`w-1 h-1 rounded-full ${isCollecting ? 'bg-primary animate-pulse' : 'bg-muted/30'}`}
                                                style={{ animationDelay: `${i * 80}ms` }}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Big letter display */}
                                <div className="text-8xl font-display font-bold text-center py-4 text-primary group-hover:scale-105 transition-transform duration-500">
                                    {fistFingerCount >= 3
                                        ? `✊`
                                        : lastPredictedLetter || '–'}
                                </div>

                                {/* Confidence / fist bar */}
                                <div className="space-y-2">
                                    <div className="flex justify-between text-[9px] font-bold uppercase tracking-widest">
                                        <span className="text-muted-foreground">
                                            {fistFingerCount >= 3 ? 'Fist closure' : 'Confidence'}
                                        </span>
                                        <span className={fistFingerCount >= 3 ? 'text-amber-400' : 'text-primary'}>
                                            {fistFingerCount >= 3
                                                ? `${fistFingerCount}/5 fingers`
                                                : `${Math.round(confidence * 100)}%`}
                                        </span>
                                    </div>
                                    <div className="h-1.5 bg-secondary/20 rounded-full overflow-hidden">
                                        <motion.div
                                            className={`h-full rounded-full ${fistFingerCount >= 3
                                                ? 'bg-gradient-to-r from-amber-400 to-primary'
                                                : 'bg-gradient-to-r from-primary to-secondary'}`}
                                            animate={{
                                                width: fistFingerCount >= 3
                                                    ? `${(fistFingerCount / 5) * 100}%`
                                                    : `${confidence * 100}%`,
                                            }}
                                            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
                                        />
                                    </div>
                                    <p className="text-[9px] text-muted-foreground italic text-center">
                                        {fistFingerCount >= 3
                                            ? 'Close remaining fingers to speak'
                                            : 'Sensor discretisation active'}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Fist gesture instruction */}
                        <Card className="glass border-amber-500/20">
                            <CardContent className="p-5 space-y-4">
                                <div className="flex items-center gap-2">
                                    <Hand className="w-4 h-4 text-amber-400" />
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                                        Fist = Speak
                                    </span>
                                </div>

                                <ol className="space-y-2 text-xs text-muted-foreground">
                                    <li className="flex gap-2">
                                        <span className="text-primary font-bold shrink-0">1.</span>
                                        <span>Sign Arabic letters one at a time</span>
                                    </li>
                                    <li className="flex gap-2">
                                        <span className="text-primary font-bold shrink-0">2.</span>
                                        <span>Return to <span className="text-foreground font-medium">open palm</span> between letters to allow repeats</span>
                                    </li>
                                    <li className="flex gap-2">
                                        <span className="text-primary font-bold shrink-0">3.</span>
                                        <span>
                                            Curl <span className="text-amber-400 font-bold">ALL 5 fingers</span> into a fist and hold for{' '}
                                            <span className="text-primary font-bold">{(FIST_HOLD_MS / 1000).toFixed(1)}s</span>
                                        </span>
                                    </li>
                                    <li className="flex gap-2">
                                        <span className="text-primary font-bold shrink-0">4.</span>
                                        <span>AI corrects &amp; speaks the sentence automatically</span>
                                    </li>
                                </ol>

                                {/* Sensitivity thresholds reference */}
                                <div className="pt-1 border-t border-primary/10 space-y-1.5">
                                    <p className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold">Sensor Thresholds</p>
                                    <div className="grid grid-cols-3 gap-1 text-[9px] text-center">
                                        <div className="bg-muted/10 rounded-lg p-1.5">
                                            <div className="text-muted-foreground/60 mb-0.5">Neutral</div>
                                            <div className="font-mono text-muted-foreground">&lt; {(GLOVE_CONFIG.THRESHOLDS.NEUTRAL_ON * 100).toFixed(0)}%</div>
                                        </div>
                                        <div className="bg-primary/10 rounded-lg p-1.5">
                                            <div className="text-primary/70 mb-0.5">Letter</div>
                                            <div className="font-mono text-primary">&gt; {(GLOVE_CONFIG.THRESHOLDS.FINGERS_ON * 100).toFixed(0)}%</div>
                                        </div>
                                        <div className="bg-amber-500/10 rounded-lg p-1.5">
                                            <div className="text-amber-400/70 mb-0.5">Fist</div>
                                            <div className="font-mono text-amber-400">&gt; {(GLOVE_CONFIG.THRESHOLDS.FIST_ON * 100).toFixed(0)}%</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1.5 pt-0.5">
                                        <Zap className="w-3 h-3 text-amber-400 shrink-0" />
                                        <span className="text-[9px] text-muted-foreground">
                                            Correction: Groq + LanguageTool (free)
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Hardware telemetry */}
                        <SensorDisplay className="border-primary/10" />

                        {/* Gesture matrix */}
                        <GloveGuide className="border-primary/10" />

                        {/* Recalibrate */}
                        <Button
                            variant="outline"
                            className="w-full py-5 rounded-2xl border-white/10 hover:bg-white/5 group transition-all"
                            onClick={resetCalibration}
                        >
                            <RefreshCcw className="w-4 h-4 mr-2 group-hover:rotate-180 transition-transform duration-500" />
                            <span className="text-xs font-bold uppercase tracking-widest">Recalibrate Interface</span>
                        </Button>
                    </div>
                </div>
            </div>

            <ScrollContainer showSpacer={false}>
                <div className="relative z-0" />
            </ScrollContainer>
        </div>
    );
};

export default Speak;
