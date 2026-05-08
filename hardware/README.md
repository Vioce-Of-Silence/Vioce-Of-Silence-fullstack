# Hardware — Arduino Glove Firmware

This directory contains the Arduino sketches for the Voice of Silence smart glove hardware.

---

## Overview

The glove uses **two Arduino boards** communicating with the client application via USB Serial:

| Board | Sketch | Sensors | Role |
|---|---|---|---|
| **Board 1** | `arduino_1_5sensors/` | 5 flex sensors (A0–A4) | Finger group selection (which finger is bent) |
| **Board 2** | `arduino_2_2sensors/` | 2 flex sensors (A0–A1) | Position encoding (B1, B2 sub-index) |

Together, the 7 sensors encode one of 36 Arabic characters using the formula:

```
letterIndex = fingerGroup × 6 + (b1 × 3 + b2)
```

---

## Wiring Diagram

### Board 1 — Finger Sensors

| Arduino Pin | Sensor | Finger | Description |
|---|---|---|---|
| A0 | Flex 1 | Thumb | Finger group 0 |
| A1 | Flex 2 | Index | Finger group 1 |
| A2 | Flex 3 | Middle | Finger group 2 |
| A3 | Flex 4 | Ring | Finger group 3 |
| A4 | Flex 5 | Pinky | Finger group 4 |

### Board 2 — Position Sensors

| Arduino Pin | Sensor | Role | States |
|---|---|---|---|
| A0 | Flex 6 (B1) | Position bit 1 | Binary: 0 or 1 |
| A1 | Flex 7 (B2) | Position bit 2 | Ternary: 0, 1, or 2 |

### Flex Sensor Circuit (per sensor)

```
+5V ──── [Flex Sensor] ──┬── Analog Pin (A0-A4)
                         │
                    [10kΩ Resistor]
                         │
                        GND
```

Each flex sensor forms a voltage divider with a 10kΩ pull-down resistor. The Arduino's ADC reads 0–1023 based on the flex angle.

---

## Signal Processing

Both sketches apply **Exponential Moving Average (EMA)** smoothing to remove electrical jitter:

```
smoothed = α × raw + (1 - α) × previous
```

| Parameter | Value | Effect |
|---|---|---|
| `EMA_ALPHA` | 0.15 | Balance between responsiveness and noise reduction |
| Baud rate | 9600 | Serial communication speed |
| Update rate | ~33 Hz (30ms delay) | Sampling frequency |

### Why EMA?

Raw ADC readings from flex sensors contain high-frequency noise (electrical interference, contact bounce). The EMA filter provides:
- **Low latency** — no buffer window like a moving average
- **Tuneable** — adjust `α` for more/less smoothing
- **Memory efficient** — only stores one previous value per sensor

---

## Serial Output Format

Both boards output **comma-separated integer values** terminated by a newline (`\n`):

**Board 1 (5 sensors):**
```
512,128,890,45,623
```

**Board 2 (2 sensors):**
```
340,780
```

The client application (Web or Flutter) reads and parses these values to perform letter prediction.

---

## Uploading Firmware

1. Open the sketch in **Arduino IDE 2.x**
2. Select your board (e.g., `Arduino Uno`, `Arduino Nano`)
3. Select the correct COM port
4. Click **Upload** (→ button)
5. Open the **Serial Monitor** (9600 baud) to verify output

---

## Calibration

Sensor readings vary between individual gloves and flex sensors. The client application handles calibration dynamically:

1. **Connect** the glove via the Speak page
2. **Flex each finger** through its full range of motion
3. The app records **min/max values** for each sensor
4. Readings are **normalized** to 0.0–1.0 based on the calibrated range
5. A **threshold** (default: 0.4) determines active/inactive state

Calibration data is persisted in the browser's localStorage (Web) or device storage (Flutter).

---

## Troubleshooting

| Issue | Solution |
|---|---|
| No serial output | Check USB cable, verify COM port in Arduino IDE |
| Erratic readings | Check wiring, ensure pull-down resistors are connected |
| Values stuck at 0 or 1023 | Flex sensor may be disconnected or damaged |
| Web Serial not available | Use Chrome, Edge, or Opera (Firefox/Safari not supported) |
| COM port not showing | Install Arduino USB drivers, try a different USB port |
