# 🖐️ Arabic Letter Prediction Model

## Overview
The letter prediction model is a real-time, edge-compatible system designed to transform raw sensor data from the data glove into specific Arabic characters. It uses a deterministic discretization algorithm rather than a traditional heavy neural network to ensure sub-5ms latency and high reliability in low-power environments.

## 📊 Model Metrics & Accuracy
- **Classification Latency:** 1-3ms (Local Execution).
- **Core Algorithm:** Multi-dimensional Boolean Thresholding.
- **Accuracy Basis:** Based on calibrated sensor ranges (0-1023) mapped to binary states.
- **Reliability:** High redundancy through 5-finger independent group selection and coordinate-based subgrouping.

## 🧠 Algorithm: Discretization & Matrix Mapping
The model operates in a two-stage process:

### 1. Finger State Discretization (A Sensors)
The system monitors 5 analog sensors (A1-A5) corresponding to the fingers.
- **Active Threshold:** `400`
- **Logic:** Any sensor value `> 400` is mapped to `1` (Active), and `< 400` is mapped to `0` (Inactive).
- **Selection:** The first active finger (binary `1`) determines the **Letter Group**.

### 2. Group Position Calculation (B Sensors)
Two additional sensors (B1, B2) monitor the hand's orientation or specific flex states to select the exact letter within the active group.
- **States:** 3 distinct states per sensor (0, 1, 2) based on ranges:
  - `0 - 340`: State 0
  - `341 - 681`: State 1
  - `682 - 1023`: State 2
- **Index Formula:** `md = (B1_state * 3 + B2_state)`
- **Constraint:** Max index is capped at `6`.

## 🔄 Execution Flow
1. **Intake:** Receive 7-integer array from glove hardware.
2. **Discretize A:** Map fingers to binary (0/1).
3. **Discretize B:** Map positions to ternary (0/1/2).
4. **Identify Group:** Find `indexOf(1)` in A-sensors.
5. **Calculate Index:** Apply `md` formula using B-sensors.
6. **Lookup:** Retrieve letter from `LetterGroups[GroupIndex][md]`.

## 📝 Letter Groups Matrix
| Finger Group | Characters (md 0-6) |
|--------------|---------------------|
| **Finger 1** | ا, ب, ت, ث, ج, ح, خ |
| **Finger 2** | د, ذ, ر, ز, س, ش, ص |
| **Finger 3** | ض, ط, ظ, ع, غ, ف, ق |
| **Finger 4** | ك, ل, م, ن, ه, و, ي |
| **Finger 5** | ء, ة, لا, إ, أ, ؤ, SPACE |
