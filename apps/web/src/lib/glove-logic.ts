import { GLOVE_CONFIG } from '@/config/glove-config';

// ─────────────────────────────────────────────────────────────────────────────
// Threshold quick-reference (see glove-config.ts for full docs)
//
//  NEUTRAL_ON  (0.18) ── all sensors below = enter neutral / rest
//  NEUTRAL_OFF (0.25) ── must rise above to leave neutral
//                ↕  0.23 gap
//  FINGERS_OFF (0.48) ── must drop below to deactivate letter
//  FINGERS_ON  (0.60) ── must rise above to activate letter gesture
//                ↕  0.14 gap
//  FIST_OFF    (0.62) ── must drop below to clear fist state
//  FIST_ON     (0.74) ── must rise above = closed fist = SPEAK trigger
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// Internal config (hardware / serial)
// ─────────────────────────────────────────────────────────────────────────────
export const GLOVE_LOGIC_INTERNAL_CONFIG = {
    baudRate: 9600,
    requiredSensors: 2,
    portFilters: [] as { usbVendorId?: number; usbProductId?: number }[],
};

// ─────────────────────────────────────────────────────────────────────────────
// Arabic letter groups
// Each finger (A1–A5) selects a group of 6 letters.
// The two position sensors (B1=A6, B2=A7) pick the exact letter inside the group.
//
//   fingerIndex × 6  +  (b1 × 3 + b2)  →  letter index (0–5)
//
// Special tokens:
//   SPACE → insert space between words
//   UNDO  → delete the last typed character
// ─────────────────────────────────────────────────────────────────────────────
export const LETTER_GROUPS: readonly (readonly string[])[] = [
    ['ا', 'ب', 'ت', 'ث', 'ج', 'ح'],        // Finger 1 (A1)
    ['خ', 'د', 'ذ', 'ر', 'ز', 'س'],        // Finger 2 (A2)
    ['ش', 'ص', 'ض', 'ط', 'ظ', 'ع'],        // Finger 3 (A3)
    ['غ', 'ف', 'ق', 'ك', 'ل', 'م'],        // Finger 4 (A4)
    ['ن', 'ه', 'و', 'ي', 'SPACE', 'UNDO'], // Finger 5 (A5) — P5=SPACE, P6=UNDO
    ['لا', 'إ', 'أ', 'ؤ', 'ء', 'ة'],       // Finger 6 (optional extra Arabic forms)
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
export interface GloveState {
    arduino1Data: number[];
    arduino2Data: number[];
    minValues: number[];
    maxValues: number[];
}

export interface PredictionResult {
    letter: string;
    confidence: number;
}

export interface FistProgress {
    /** Whether all 5 finger sensors are currently in the "closed" state. */
    isFist: boolean;
    /**
     * 0–1 fraction of FIST_HOLD_MS that has elapsed since the fist started.
     * 1.0 means the hold threshold has been reached and speak should fire.
     */
    progress: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Hysteresis state tracking
//
// We maintain per-sensor boolean state so that a sensor must cross the ON
// threshold to activate and the OFF threshold to deactivate.  This eliminates
// flickering when a sensor hovers near the boundary.
// ─────────────────────────────────────────────────────────────────────────────

/** Per-sensor active state for finger hysteresis (indices 0–4). */
const _fingerHysteresisState: boolean[] = [false, false, false, false, false];

/** Per-sensor active state for fist detection hysteresis (indices 0–4). */
const _fistHysteresisState: boolean[] = [false, false, false, false, false];

/** Global neutral hysteresis state.  true = currently in neutral. */
let _neutralHysteresisState = false;

/**
 * Reset all hysteresis state.  Call this when calibration is reset or
 * when the user disconnects / reconnects the glove.
 */
export function resetHysteresisState(): void {
    _fingerHysteresisState.fill(false);
    _fistHysteresisState.fill(false);
    _neutralHysteresisState = false;
    _majorityBuffer.length = 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// Majority voting buffer
// ─────────────────────────────────────────────────────────────────────────────

/** Ring buffer of the last N predicted letters.  Used for majority voting. */
const _majorityBuffer: (string | null)[] = [];

/**
 * Push a prediction into the majority buffer and return the consensus letter
 * (or null if the buffer doesn't yet have enough unanimous votes).
 *
 * The buffer size is GLOVE_CONFIG.PREDICTION.MAJORITY_VOTE_COUNT.
 * Consensus = all entries in the buffer are the same non-null letter.
 */
export function pushMajorityVote(letter: string | null): string | null {
    const required = GLOVE_CONFIG.PREDICTION.MAJORITY_VOTE_COUNT;

    _majorityBuffer.push(letter);
    if (_majorityBuffer.length > required) {
        _majorityBuffer.shift();
    }

    if (_majorityBuffer.length < required) return null;

    // Check unanimity
    const first = _majorityBuffer[0];
    if (first === null) return null;

    for (let i = 1; i < _majorityBuffer.length; i++) {
        if (_majorityBuffer[i] !== first) return null;
    }

    return first;
}

// ─────────────────────────────────────────────────────────────────────────────
// Software EMA smoothing (2nd stage)
// ─────────────────────────────────────────────────────────────────────────────

/** Previous smoothed values (initialised on first call). */
let _prevSmoothed: number[] | null = null;

/**
 * Apply software-side EMA smoothing with spike rejection.
 * This is the second filtering stage after the Arduino's hardware EMA.
 *
 * @param rawSensors - Incoming sensor values (already hardware-smoothed)
 * @returns Smoothed sensor values
 */
export function applySoftwareSmoothing(rawSensors: number[]): number[] {
    const { SOFTWARE_EMA_ALPHA, SPIKE_THRESHOLD, SPIKE_EMA_ALPHA } = GLOVE_CONFIG.SMOOTHING;

    if (!_prevSmoothed || _prevSmoothed.length !== rawSensors.length) {
        // First call — seed with current values
        _prevSmoothed = [...rawSensors];
        return [...rawSensors];
    }

    const result: number[] = new Array(rawSensors.length);

    for (let i = 0; i < rawSensors.length; i++) {
        const diff = Math.abs(rawSensors[i] - _prevSmoothed[i]) / 1023;

        // Use reduced alpha for spikes (probable electrical glitch)
        const alpha = diff > SPIKE_THRESHOLD ? SPIKE_EMA_ALPHA : SOFTWARE_EMA_ALPHA;

        result[i] = Math.round(alpha * rawSensors[i] + (1 - alpha) * _prevSmoothed[i]);
    }

    _prevSmoothed = [...result];
    return result;
}

/**
 * Reset the software smoothing state (e.g. on disconnect/reconnect).
 */
export function resetSoftwareSmoothing(): void {
    _prevSmoothed = null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sensor normalisation
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Map raw ADC sensor values (0–1023) to a 0–1 normalised range using the
 * per-sensor min/max values captured during calibration.
 *
 * Falls back to the full 0–1023 range when the sensor has not been calibrated
 * yet (min still at its initial 1023, max still at 0) so the HUD shows live
 * data immediately on first connection.
 */
export function getNormalizedSensors(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
): number[] {
    if (!sensors || sensors.length < 7) return Array(7).fill(0) as number[];

    return Array.from({ length: 7 }, (_, i) => {
        // Use full range as fallback when uncalibrated
        const min = minValues[i] === 1023 ? 0 : minValues[i];
        const max = maxValues[i] === 0 ? 1023 : maxValues[i];
        const range = max - min;

        if (range <= 0) return 0;

        const clamped = Math.max(min, Math.min(max, sensors[i]));
        return (clamped - min) / range;
    });
}

/**
 * Discretise the 5 finger sensors into binary active (1) / inactive (0) states
 * using HYSTERESIS to prevent flickering at threshold boundaries.
 *
 * A sensor transitions to ACTIVE when its normalised value rises ABOVE FINGERS_ON.
 * It transitions back to INACTIVE only when it drops BELOW FINGERS_OFF.
 * Values between OFF and ON maintain their previous state (hysteresis band).
 */
export function getBinarySensors(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
): number[] {
    const normalized = getNormalizedSensors(sensors, minValues, maxValues);
    const { FINGERS_ON, FINGERS_OFF } = GLOVE_CONFIG.THRESHOLDS;

    return normalized.map((val, i) => {
        if (i >= 5) {
            // Position sensors use the legacy threshold (no hysteresis needed)
            return val > GLOVE_CONFIG.THRESHOLDS.FINGERS ? 1 : 0;
        }

        // Apply hysteresis for finger sensors (A1–A5)
        if (val > FINGERS_ON) {
            _fingerHysteresisState[i] = true;
        } else if (val < FINGERS_OFF) {
            _fingerHysteresisState[i] = false;
        }
        // else: in the hysteresis band — keep previous state

        return _fingerHysteresisState[i] ? 1 : 0;
    });
}

// ─────────────────────────────────────────────────────────────────────────────
// Letter prediction
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Predict the Arabic letter (or special token) from 7 sensor values.
 *
 * Returns null when:
 *   • data is incomplete / invalid
 *   • no finger is active (fist or rest pose)
 *   • the computed position index has no corresponding letter
 */
export function predictGloveLetter(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
): PredictionResult | null {
    if (!sensors || sensors.length < 7) return null;

    // 1. Discretise finger sensors (A1–A5) WITH hysteresis
    const binary = getBinarySensors(sensors, minValues, maxValues);

    // 2. Find the FIRST active finger (lowest index wins)
    let fingerIndex = -1;
    for (let i = 0; i < 5; i++) {
        if (binary[i] === 1) {
            fingerIndex = i;
            break;
        }
    }

    // No active finger → fist / rest pose, not a letter gesture
    if (fingerIndex === -1) return null;

    // 3. Discretise position sensors (B1=A6, B2=A7)
    const discretizeB1 = (val: number, idx: number): 0 | 1 => {
        const min = minValues[idx];
        const max = maxValues[idx];
        let range = max - min;
        if (range <= 0) range = 1023;
        const clamped = Math.max(min, Math.min(max, val));
        const norm = (clamped - min) / range;
        // B1 is inverted: high norm → state 0, low norm → state 1
        return norm > GLOVE_CONFIG.THRESHOLDS.B1_INVERTED ? 0 : 1;
    };

    const discretizeB2 = (val: number, idx: number): 0 | 1 | 2 => {
        const min = minValues[idx];
        const max = maxValues[idx];
        let range = max - min;
        if (range <= 0) range = 1023;
        const clamped = Math.max(min, Math.min(max, val));
        const norm = (clamped - min) / range;
        if (norm < GLOVE_CONFIG.THRESHOLDS.B2.STATE_2) return 2;
        if (norm < GLOVE_CONFIG.THRESHOLDS.B2.STATE_1) return 1;
        return 0;
    };

    const b1 = discretizeB1(sensors[5], 5);
    const b2 = discretizeB2(sensors[6], 6);

    // 4. Compute letter index within the group (0–5)
    const md = b1 * 3 + b2; // range: 0×3+0=0 … 1×3+2=5

    const group = LETTER_GROUPS[fingerIndex];
    if (!group) return null;

    const targetLetter = group[md];
    if (!targetLetter) return null;

    // 5. Confidence: penalise ambiguous multi-finger activations
    const activeCount = binary.slice(0, 5).filter(v => v === 1).length;
    const confidence = activeCount === 1 ? 0.95 : activeCount > 1 ? 0.55 : 0.2;

    return {
        letter: targetLetter,
        confidence: parseFloat(confidence.toFixed(2)),
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// Fist gesture detection
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Detect whether the user is making a closed-fist gesture (SPEAK trigger)
 * using HYSTERESIS to prevent false triggers.
 *
 * Physics:
 *   Finger BENT (curled) → HIGH resistance → HIGH ADC → HIGH normalised value.
 *   A closed fist means ALL 5 fingers are curled → ALL sensors report HIGH.
 *
 * Detection rule (with hysteresis):
 *   Each finger sensor must rise ABOVE FIST_ON (0.74) to be considered "fist-closed".
 *   It must drop BELOW FIST_OFF (0.62) to be considered "fist-released".
 *   ALL 5 must be in "fist-closed" state simultaneously.
 *
 * This is intentionally well above the single-finger FINGERS_ON threshold (0.60)
 * so that a normal letter gesture (one finger bent) can NEVER accidentally
 * trigger a fist.  Dead-band: FIST_ON (0.74) vs FINGERS_ON (0.60) = 0.14.
 */
export function detectFistGesture(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
): boolean {
    if (!sensors || sensors.length < 5) return false;

    const normalized = getNormalizedSensors(sensors, minValues, maxValues);
    const { FIST_ON, FIST_OFF } = GLOVE_CONFIG.THRESHOLDS;

    for (let i = 0; i < 5; i++) {
        if (normalized[i] > FIST_ON) {
            _fistHysteresisState[i] = true;
        } else if (normalized[i] < FIST_OFF) {
            _fistHysteresisState[i] = false;
        }
        // else: in the hysteresis band — keep previous state
    }

    // ALL 5 finger sensors must be in "fist-closed" state
    return _fistHysteresisState.every(s => s);
}

/**
 * Detect whether the hand is in a neutral / rest pose (open palm, all relaxed)
 * using HYSTERESIS.
 *
 * Detection rule (with hysteresis):
 *   ALL 5 sensors must drop BELOW NEUTRAL_ON (0.18) to enter neutral.
 *   Any sensor rising ABOVE NEUTRAL_OFF (0.25) exits neutral.
 *
 * When neutral is detected in the Speak page:
 *   • lastPredictedLetter is cleared → the same letter can be signed again.
 *   • Any partial letter-hold debounce is cancelled.
 *
 * Wide gap from FINGERS_OFF (0.48) means normal letter poses never look neutral.
 */
export function isNeutralPose(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
): boolean {
    if (!sensors || sensors.length < 5) return false;

    const normalized = getNormalizedSensors(sensors, minValues, maxValues);
    const { NEUTRAL_ON, NEUTRAL_OFF } = GLOVE_CONFIG.THRESHOLDS;

    // Check if ALL sensors are below neutral entry threshold
    const allBelowEntry = normalized.slice(0, 5).every(val => val < NEUTRAL_ON);
    // Check if ANY sensor is above neutral exit threshold
    const anyAboveExit = normalized.slice(0, 5).some(val => val > NEUTRAL_OFF);

    if (allBelowEntry) {
        _neutralHysteresisState = true;
    } else if (anyAboveExit) {
        _neutralHysteresisState = false;
    }
    // else: in the hysteresis band — keep previous state

    return _neutralHysteresisState;
}

/**
 * Return the count of finger sensors (A1–A5) that are currently above the
 * FIST_ON threshold (with hysteresis).  Useful for showing per-sensor
 * fist-progress in the UI.
 *
 * @returns number 0–5
 */
export function countFistFingers(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
): number {
    if (!sensors || sensors.length < 5) return 0;

    const normalized = getNormalizedSensors(sensors, minValues, maxValues);
    const { FIST_ON, FIST_OFF } = GLOVE_CONFIG.THRESHOLDS;

    let count = 0;
    for (let i = 0; i < 5; i++) {
        if (normalized[i] > FIST_ON) {
            _fistHysteresisState[i] = true;
        } else if (normalized[i] < FIST_OFF) {
            _fistHysteresisState[i] = false;
        }
        if (_fistHysteresisState[i]) count++;
    }

    return count;
}

/**
 * Calculate the real-time progress of a fist-hold gesture (0 – 1).
 *
 * Progress reaches 1.0 after the hand has been fully closed (all sensors above
 * FIST_ON) for FIST_HOLD_MS milliseconds.
 *
 * @param sensors       - current merged sensor array (7 values)
 * @param minValues     - calibration min values
 * @param maxValues     - calibration max values
 * @param fistStartTime - Date.now() timestamp when the fist was first detected,
 *                        or null if no fist is currently held
 * @returns FistProgress { isFist, progress }
 */
export function getFistProgress(
    sensors: number[],
    minValues: number[],
    maxValues: number[],
    fistStartTime: number | null,
): FistProgress {
    const isFist = detectFistGesture(sensors, minValues, maxValues);

    if (!isFist || fistStartTime === null) {
        return { isFist, progress: 0 };
    }

    const elapsed = Date.now() - fistStartTime;
    const progress = Math.min(elapsed / GLOVE_CONFIG.SPEAK.FIST_HOLD_MS, 1);

    return { isFist, progress };
}

// ─────────────────────────────────────────────────────────────────────────────
// Serial stream utility
// ─────────────────────────────────────────────────────────────────────────────

/**
 * TransformStream controller that splits a raw serial byte stream on newlines
 * so each enqueued chunk is a single complete line of sensor data.
 */
export class LineBreakTransformer {
    private container = '';

    transform(chunk: string, controller: TransformStreamDefaultController<string>): void {
        this.container += chunk;
        const lines = this.container.split('\n');
        // Keep the last (potentially incomplete) fragment for the next chunk
        this.container = lines.pop() ?? '';
        for (const line of lines) {
            controller.enqueue(line);
        }
    }

    flush(controller: TransformStreamDefaultController<string>): void {
        if (this.container) {
            controller.enqueue(this.container);
        }
    }
}
