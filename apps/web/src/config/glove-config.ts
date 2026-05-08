/**
 * Glove Configuration
 * ─────────────────────────────────────────────────────────────────────────────
 * All time values are in MILLISECONDS.
 * All threshold values are normalised (0 – 1).
 *
 * HOW FLEX SENSORS WORK IN THIS GLOVE
 * ─────────────────────────────────────
 * • Finger STRAIGHT (open)  → LOW resistance → LOW ADC value → LOW normalised (≈ 0)
 * • Finger BENT   (curled)  → HIGH resistance → HIGH ADC value → HIGH normalised (≈ 1)
 *
 * Therefore:
 *   LETTER gesture  = exactly ONE finger bent  → that sensor HIGH, others LOW
 *   SPEAK gesture   = ALL  5 fingers bent      → ALL  sensors HIGH  (closed fist)
 *   NEUTRAL / rest  = ALL  5 fingers straight  → ALL  sensors LOW   (open palm)
 *
 * REFACTORED (v2) — Changes from original:
 * ─────────────────────────────────────────
 *   • Added HYSTERESIS to all thresholds (separate ON/OFF values)
 *   • Increased LETTER_DEBOUNCE_MS 150 → 250 ms (fewer false letters, more comfortable)
 *   • Lowered FIST_HOLD_MS 500 → 400 ms (feels snappier to speak)
 *   • Added MAJORITY_VOTE_COUNT for letter prediction stability
 *   • Added SOFTWARE_EMA_ALPHA for second-stage smoothing
 *   • Widened dead-bands between threshold zones
 */

export const GLOVE_CONFIG = {

    // ── Speak Page ────────────────────────────────────────────────────────────
    SPEAK: {
        /**
         * SPEAK is triggered ONLY by the closed-fist gesture.
         * All timer-based auto-send has been removed — the glove is the only trigger.
         */

        /** How long (ms) the user must hold the fist before speech fires.
         *  Reduced from 500 → 400 for snappier response. */
        FIST_HOLD_MS: 400,

        /**
         * Cooldown (ms) after a fist-speak fires before the next one can trigger.
         * Prevents the hand opening after speaking from immediately re-triggering.
         */
        FIST_COOLDOWN_MS: 2000,

        /** Minimum sentence length (chars) before the fist gesture activates. */
        FIST_MIN_CHARS: 1,

        /**
         * A sensor reading must be stable for this many ms before the letter
         * is accepted into the sentence.  Filters out electrical noise / glitches.
         *
         * Increased from 150 → 250 ms for more comfortable and accurate signing.
         * Combined with majority voting, this eliminates virtually all false letters.
         */
        LETTER_DEBOUNCE_MS: 250,

        /**
         * Maximum characters in the sentence before a manual warning is shown.
         * (No automatic send — user must still fist to speak.)
         */
        MAX_CHARS: 60,
    },

    // ── Chat Page ─────────────────────────────────────────────────────────────
    CHAT: {
        /** Fist hold time in chat (can be shorter for faster conversational use). */
        FIST_HOLD_MS: 400,
        FIST_COOLDOWN_MS: 2000,
        FIST_MIN_CHARS: 1,
        LETTER_DEBOUNCE_MS: 250,
    },

    // ── Real-time Correction ──────────────────────────────────────────────────
    CORRECTION: {
        /** Debounce before sending a word to /api/glove/correct after a SPACE. */
        WORD_DEBOUNCE_MS: 400,

        /** Show AI-corrected preview below the raw composed text. */
        SHOW_LIVE_PREVIEW: true,

        /** Minimum word length before requesting live correction. */
        MIN_WORD_LENGTH: 2,
    },

    // ── Common ────────────────────────────────────────────────────────────────

    /** Minimum prediction confidence (0–1) to accept a letter.
     *  Set to 0.65 — balanced between false-positive rejection and sensitivity. */
    MIN_LETTER_CONFIDENCE: 0.65,

    /** Auto-space: if no new letter arrives within this window the glove inserts
     *  a space to separate words.  Still gesture-driven — the space is inserted
     *  locally; speech only fires on fist. */
    AUTO_SPACE_MS: 1800,

    // ── Software Smoothing (2nd stage, after Arduino EMA) ────────────────────
    SMOOTHING: {
        /**
         * Software-side EMA alpha applied on every incoming sensor reading.
         * Acts as a second-stage low-pass filter after the Arduino's hardware EMA.
         *
         * Range: 0.0 (frozen) – 1.0 (no filter)
         * 0.25 provides gentle smoothing without introducing perceptible lag.
         */
        SOFTWARE_EMA_ALPHA: 0.25,

        /**
         * Spike rejection: if a new reading differs from the previous EMA value
         * by more than this fraction of the full range (1023), it's treated as an
         * outlier and the EMA alpha is temporarily reduced to 0.05 (almost ignored).
         *
         * 0.35 = a jump of more than ~358 ADC counts is considered a spike.
         */
        SPIKE_THRESHOLD: 0.35,

        /** Reduced alpha used when a spike is detected. */
        SPIKE_EMA_ALPHA: 0.05,
    },

    // ── Majority Voting ──────────────────────────────────────────────────────
    PREDICTION: {
        /**
         * How many consecutive identical letter predictions are required before
         * the letter is considered stable enough to enter the debounce phase.
         *
         * This prevents single-frame glitches from even starting the debounce timer.
         * 2 consecutive frames at ~30 ms each = ~60 ms minimum consistency.
         * Reduced from 3 → 2 for faster letter acceptance.
         */
        MAJORITY_VOTE_COUNT: 2,
    },

    // ── Sensor Discretisation Thresholds ─────────────────────────────────────
    //
    // HYSTERESIS:  Each threshold has two values:
    //   • ON  — the level a sensor must EXCEED to transition from inactive → active
    //   • OFF — the level a sensor must DROP BELOW to transition from active → inactive
    //
    //   ON > OFF always.  The gap (ON − OFF) is the hysteresis band.
    //   This prevents flickering when a sensor hovers near the threshold.
    //
    THRESHOLDS: {
        /**
         * FINGER threshold (A1 – A5).
         * Normalised value ABOVE FINGERS_ON  → finger becomes active (for LETTER gestures)
         * Normalised value BELOW FINGERS_OFF → finger becomes inactive
         *
         * Hysteresis band: 0.52 − 0.38 = 0.14
         * Lowered from 0.60/0.48 to improve sensitivity — especially for Finger 1
         * (letter ا) which requires less bend to activate.
         */
        FINGERS: 0.50,        // Legacy single-value (used as fallback)
        FINGERS_ON: 0.52,     // Must rise ABOVE this to activate
        FINGERS_OFF: 0.38,    // Must fall BELOW this to deactivate

        /**
         * FIST threshold — used by detectFistGesture().
         * ALL 5 finger sensors must be ABOVE this value for a closed fist.
         *
         * Hysteresis band: 0.74 − 0.62 = 0.12
         * Must be comfortably higher than FINGERS_ON (0.52) so that a single bent
         * finger during letter signing cannot accidentally trigger the fist.
         * Dead-band: FIST_ON (0.74) vs FINGERS_ON (0.52) = 0.22.
         */
        FIST_HIGH: 0.72,       // Legacy single-value (used as fallback)
        FIST_ON: 0.74,         // Must rise ABOVE this for fist detection
        FIST_OFF: 0.62,        // Must fall BELOW this to clear fist state

        /**
         * NEUTRAL threshold.
         * ALL 5 sensors must be BELOW this value for the hand to be considered
         * in a neutral / rest pose.
         *
         * Hysteresis band: 0.25 − 0.18 = 0.07
         * When neutral is detected:
         *   • lastPredictedLetter is cleared → same letter can be signed twice.
         *   • Any partial letter hold is cancelled.
         *
         * Must be well below FINGERS_OFF (0.48): NEUTRAL_OFF (0.25) vs FINGERS_OFF (0.48) = 0.23 gap.
         */
        NEUTRAL: 0.22,          // Legacy single-value
        NEUTRAL_ON: 0.18,       // Must drop BELOW this to enter neutral
        NEUTRAL_OFF: 0.25,      // Must rise ABOVE this to leave neutral

        /**
         * B1 sensor (A6 — first position sensor, 2-finger Arduino).
         * Inverted: norm > threshold → state 0 ; norm ≤ threshold → state 1.
         */
        B1_INVERTED: 0.50,

        /**
         * B2 sensor (A7 — second position sensor, 2-finger Arduino).
         * Produces 3 discrete states (0 / 1 / 2).
         *   norm < STATE_2  → state 2
         *   norm < STATE_1  → state 1
         *   otherwise       → state 0
         */
        B2: {
            STATE_2: 0.25,
            STATE_1: 0.42,
        },
    },

} as const;

/** Convenience type exported for callers that need the config shape. */
export type GloveConfig = typeof GLOVE_CONFIG;
