# 🖐️ Arabic Letter Prediction Model

## Overview

The letter prediction model is a real-time, edge-compatible system designed to transform raw sensor data from the smart glove into specific Arabic characters. It uses a **deterministic discretization algorithm** rather than a neural network to ensure sub-5ms latency and high reliability in low-power environments.

## 📊 Model Metrics & Accuracy

| Metric | Value |
|---|---|
| **Classification Latency** | 1-3ms (local execution) |
| **Core Algorithm** | Multi-dimensional Boolean Thresholding |
| **Input** | 7 analog sensor values (0-1023 ADC range) |
| **Output** | 1 of 36 Arabic characters |
| **Reliability** | High — 5-finger independent group selection + coordinate-based subgrouping |

## 🧠 Algorithm: Discretization & Matrix Mapping

The model operates in a two-stage process, implemented in `apps/web/src/lib/glove-logic.ts` (Web) and replicated in the Flutter mobile app.

### 1. Finger State Discretization (A Sensors)

The system monitors 5 analog sensors (A0–A4) corresponding to the fingers.

- **Normalization:** Each sensor value is mapped to 0.0–1.0 using calibrated min/max values.
- **Threshold:** Default `0.4` (configurable in `apps/web/src/config/glove-config.ts`)
- **Logic:** Any normalized value `> threshold` → `1` (Active), otherwise → `0` (Inactive).
- **Selection:** The first active finger (first `1` in the binary array) determines the **Letter Group**.

### 2. Group Position Calculation (B Sensors)

Two additional sensors (B1, B2) determine the exact letter within the active group.

- **States:** Multi-state mapping based on ADC value ranges:
  - `0 – 340`: State 0
  - `341 – 681`: State 1
  - `682 – 1023`: State 2
- **Index Formula:** `md = (B1_state × 3 + B2_state)`
- **Constraint:** Maximum index capped at `6` (7 letters per group).

## 🔄 Execution Flow

```
1. Intake    → Receive 7-integer array from glove hardware
2. Normalize → Map each value to 0.0–1.0 using calibrated min/max
3. Discretize A → Threshold fingers to binary (0/1)
4. Discretize B → Map position sensors to ternary states (0/1/2)
5. Group     → Find indexOf(1) in A-sensors → letter group index
6. Index     → Apply md = B1×3 + B2 → position within group
7. Lookup    → Retrieve letter from LETTER_GROUPS[groupIndex][md]
```

## 📝 Letter Groups Matrix

Defined in `packages/shared/src/constants/index.ts`:

| Finger Group | Characters (md 0–6) |
|---|---|
| **Finger 0** (Thumb) | ا, ب, ت, ث, ج, ح, خ |
| **Finger 1** (Index) | د, ذ, ر, ز, س, ش, ص |
| **Finger 2** (Middle) | ض, ط, ظ, ع, غ, ف, ق |
| **Finger 3** (Ring) | ك, ل, م, ن, ه, و, ي |
| **Finger 4** (Pinky) | ء, ة, لا, إ, أ, ؤ, SPACE |

## ⚙️ Calibration

Sensor readings vary between individual gloves. The calibration process:

1. **Auto-detect:** The system records the min and max ADC values seen during use.
2. **Store:** Calibration data is persisted in `localStorage` (Web) or device storage (Flutter).
3. **Reset:** Users can trigger a manual calibration reset from the Speak page UI.
4. **Normalization:** `normalized = (raw - min) / (max - min)`, clamped to [0, 1].

## 🔧 Tuning

Key parameters in `apps/web/src/config/glove-config.ts`:

| Parameter | Default | Description |
|---|---|---|
| Active threshold | `0.4` | Normalized value above which a finger is considered "active" |
| Auto-space timeout | Configurable | Idle time before automatically inserting a space |
| EMA alpha | `0.15` | Smoothing factor (set in Arduino firmware) |
| Sampling rate | ~33 Hz | Arduino `delay(30)` → 30ms between readings |
