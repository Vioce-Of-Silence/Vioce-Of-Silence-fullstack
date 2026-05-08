// ─────────────────────────────────────────────────────────────────────────────
// Voice of Silence — Arduino Glove (2 Position Sensors — B1, B2)
// Hardware-level EMA (Exponential Moving Average) smoothing
// ─────────────────────────────────────────────────────────────────────────────

const int numSensors = 2;

// EMA smoothing factor (0.0 – 1.0)
//   Lower  = smoother / slower (more lag)
//   Higher = faster / more responsive (less smoothing)
//   0.15 is a sweet spot: removes electrical jitter while staying responsive
const float EMA_ALPHA = 0.15;

// Smoothed values (floating-point for precision)
float smoothed[numSensors];
bool  initialised = false;

void setup() {
  Serial.begin(9600);
}

void loop() {
  for (int i = 0; i < numSensors; i++) {
    int raw = analogRead(i);

    if (!initialised) {
      // Seed the filter with the first reading
      smoothed[i] = (float)raw;
    } else {
      // Exponential Moving Average: newVal = alpha * raw + (1 - alpha) * prev
      smoothed[i] = EMA_ALPHA * raw + (1.0 - EMA_ALPHA) * smoothed[i];
    }

    Serial.print((int)smoothed[i]);
    if (i < numSensors - 1) Serial.print(",");
  }

  initialised = true;
  Serial.println();
  delay(30); // Faster update rate (30ms) for smoother EMA convergence
}