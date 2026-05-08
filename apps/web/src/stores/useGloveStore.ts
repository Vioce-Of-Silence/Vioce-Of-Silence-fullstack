import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { GLOVE_LOGIC_INTERNAL_CONFIG, LineBreakTransformer, applySoftwareSmoothing, resetSoftwareSmoothing, resetHysteresisState } from '@/lib/glove-logic';
import { toast } from 'sonner';

// @ts-ignore
interface SerialPort extends EventTarget {
    open(options: { baudRate: number }): Promise<void>;
    close(): Promise<void>;
    readable: ReadableStream<string> | null;
}

interface GloveState {
    // @ts-ignore
    ports: SerialPort[];
    readers: ReadableStreamDefaultReader[];
    detectedDevices: [boolean, boolean];
    isCollecting: boolean;
    minValues: number[];
    maxValues: number[];
    arduino1Data: number[];
    arduino2Data: number[];

    connect: () => Promise<void>;
    disconnect: () => Promise<void>;
    toggleCollecting: () => void;
    updateData: (data: number[], arduinoIndex: 1 | 2) => void;
    resetCalibration: () => void;
}

export const useGloveStore = create<GloveState>()(
    persist(
        (set, get) => ({
            ports: [],
            readers: [],
            detectedDevices: [false, false],
            isCollecting: false,
            minValues: Array(7).fill(1023),
            maxValues: Array(7).fill(0),
            arduino1Data: [0, 0, 0, 0, 0],
            arduino2Data: [0, 0],

            connect: async () => {
                // @ts-ignore
                if (!navigator.serial) {
                    toast.error('Web Serial not supported in this browser');
                    throw new Error('Web Serial not supported in this browser');
                }

                const setupPort = async (port: any, portIndex: number): Promise<boolean> => {
                    if (get().ports.includes(port)) {
                        toast.info(`Glove ${portIndex} is already connected.`);
                        return true;
                    }

                    const loadingToast = toast.loading(`Step 1: Opening port for Glove ${portIndex}...`);

                    // Attempt to open safely
                    try {
                        await port.open({ baudRate: GLOVE_LOGIC_INTERNAL_CONFIG.baudRate });
                    } catch (openErr: any) {
                        toast.dismiss(loadingToast);
                        if (openErr.name === 'InvalidStateError') {
                            toast.warning(`Glove ${portIndex} port was left open from a previous session. Reusing it.`);
                        } else {
                            toast.error(`Failed to open Glove ${portIndex}. Is it open in Arduino IDE?`);
                            console.error("Failed to open port:", openErr);
                            return false; 
                        }
                    }

                    toast.loading(`Step 2: Attaching data reader for Glove ${portIndex}...`, { id: loadingToast });

                    let reader: ReadableStreamDefaultReader;
                    try {
                        reader = port.readable!
                            .pipeThrough(new TextDecoderStream())
                            .pipeThrough(new TransformStream(new LineBreakTransformer()))
                            .getReader();
                    } catch (e) {
                        toast.dismiss(loadingToast);
                        toast.error(`Failed to read from Glove ${portIndex}. Try unplugging and replugging the USB cable.`);
                        console.error("Failed to setup reader:", e);
                        try { await port.close(); } catch (_) {}
                        return false;
                    }

                    set(state => ({
                        ports: [...state.ports, port],
                        readers: [...state.readers, reader]
                    }));

                    toast.loading(`Step 3: Waiting for valid data from Glove ${portIndex}...`, { id: loadingToast });

                    // We will return a Promise that resolves ONLY when the first valid data arrives, or rejects if it times out
                    return new Promise<boolean>((resolve) => {
                        let dataReceived = false;

                        // Timeout after 10 seconds if no data
                        const timeoutId = setTimeout(() => {
                            if (!dataReceived) {
                                toast.dismiss(loadingToast);
                                toast.error(`Timeout! Glove ${portIndex} is connected but sending NO data. Check baud rate (9600) and ensure Serial.println() is used.`);
                                resolve(false); // We don't block the whole process, but this port failed the test
                            }
                        }, 10000);

                        // Listening loop
                        (async () => {
                            try {
                                while (true) {
                                    const { value, done } = await reader.read();
                                    if (done) break;
                                    if (value) {
                                        const parts = value.trim().split(/[,\s\t:]+/).map(Number).filter(n => !isNaN(n));
                                        
                                        if (parts.length > 0) {
                                            if (!dataReceived) {
                                                dataReceived = true;
                                                clearTimeout(timeoutId);
                                                toast.dismiss(loadingToast);
                                                toast.success(`Success! Glove ${portIndex} is sending data (Length: ${parts.length})`);
                                                resolve(true); // Let the connection process move to the next step
                                            }

                                            // Differentiate by payload size
                                            if (parts.length >= 5) {
                                                get().updateData(parts.slice(0, 5), 1);
                                            } else if (parts.length >= 2) {
                                                get().updateData(parts.slice(0, 2), 2);
                                            } else {
                                                console.warn("Glove data ignored due to unexpected length:", parts.length, parts);
                                            }
                                        }
                                    }
                                }
                            } catch (err) {
                                console.warn('Stream processing stopped/error:', err);
                            } finally {
                                try { reader.releaseLock(); } catch(e) {}
                                try { await port.close(); } catch(e) {}
                                
                                // Remove from active lists
                                set(state => ({
                                    ports: state.ports.filter(p => p !== port),
                                    readers: state.readers.filter(r => r !== reader)
                                }));
                            }
                        })();
                    });
                };

                try {
                    // 1. Check existing ports
                    // @ts-ignore
                    const existingPorts = await navigator.serial.getPorts();
                    
                    if (existingPorts.length > 0) {
                        toast.info(`Found ${existingPorts.length} previously authorized glove(s). Testing connections...`);
                        let portIndex = 1;
                        for (const port of existingPorts) {
                            if (get().ports.length >= 2) break;
                            const success = await setupPort(port, portIndex);
                            if (success) portIndex++;
                        }
                    }

                    // 2. Request exactly ONE new port if we still don't have 2
                    // We CANNOT use a while loop because browsers strictly require a fresh user click for EVERY requestPort call.
                    // The original developer (dokey) was right!
                    if (get().ports.length < 2) {
                        try {
                            toast.info(`Please select Glove ${get().ports.length + 1} from the popup.`);
                            // @ts-ignore
                            const options = GLOVE_LOGIC_INTERNAL_CONFIG.portFilters.length > 0
                                ? { filters: GLOVE_LOGIC_INTERNAL_CONFIG.portFilters }
                                : {};
                            // @ts-ignore
                            const port = await navigator.serial.requestPort(options);
                            await setupPort(port, get().ports.length + 1);
                        } catch (err: any) {
                            console.log("User cancelled port request or port error:", err);
                            if (get().ports.length === 0) {
                                toast.error('Connection cancelled or failed. No gloves connected.');
                                throw err;
                            }
                        }
                    }

                    if (get().ports.length === 0) {
                        throw new Error('No ports connected. Please select a port.');
                    } else if (get().ports.length === 1) {
                        toast.warning('Only ONE glove is currently active.', {
                            description: 'You need to authorize the second glove.',
                            action: {
                                label: 'Connect Glove 2',
                                onClick: () => get().connect()
                            },
                            duration: 10000 // Keep it visible so they have time to click
                        });
                    } else {
                        toast.success('BOTH gloves are active and sending data!');
                    }
                } catch (err: any) {
                    console.error('Glove Connection Error:', err);
                    throw err;
                }
            },

            disconnect: async () => {
                const { readers } = get();
                
                // Cancel all readers. This causes reader.read() to return done=true.
                // The finally block in the listening loop will handle releasing locks, closing ports,
                // and clearing the state arrays.
                for (const reader of readers) {
                    try { await reader.cancel(); } catch (e) { console.error("Error canceling reader:", e); }
                }

                // Reset smoothing & hysteresis state for clean reconnection
                resetSoftwareSmoothing();
                resetHysteresisState();
                
                set({
                    detectedDevices: [false, false],
                    isCollecting: false,
                    minValues: Array(7).fill(1023),
                    maxValues: Array(7).fill(0),
                    arduino1Data: [0, 0, 0, 0, 0],
                    arduino2Data: [0, 0]
                });
            },

            toggleCollecting: () => set(state => ({ isCollecting: !state.isCollecting })),

            updateData: (parts, arduinoIndex) => {
                // Apply software EMA smoothing (2nd stage after Arduino hardware EMA)
                // We build the full 7-sensor array for smoothing context, then extract back
                const currentState = get();
                const fullSensors = [...currentState.arduino1Data, ...currentState.arduino2Data];
                const offset = arduinoIndex === 1 ? 0 : 5;

                // Merge new parts into the full array
                parts.forEach((val, i) => { fullSensors[offset + i] = val; });

                // Apply software smoothing to the full 7-sensor array
                const smoothed = applySoftwareSmoothing(fullSensors);

                // Extract back the smoothed values for the specific arduino
                const smoothedParts = arduinoIndex === 1
                    ? smoothed.slice(0, 5)
                    : smoothed.slice(5, 7);

                set(state => {
                    const newMin = [...state.minValues];
                    const newMax = [...state.maxValues];

                    smoothedParts.forEach((val, i) => {
                        const idx = offset + i;
                        if (val < newMin[idx]) newMin[idx] = val;
                        if (val > newMax[idx]) newMax[idx] = val;
                    });

                    const newDevices = [...state.detectedDevices] as [boolean, boolean];
                    newDevices[arduinoIndex - 1] = true;

                    return {
                        minValues: newMin,
                        maxValues: newMax,
                        detectedDevices: newDevices,
                        [arduinoIndex === 1 ? 'arduino1Data' : 'arduino2Data']: smoothedParts
                    };
                });
            },

            resetCalibration: () => {
                // Reset smoothing and hysteresis for clean recalibration
                resetSoftwareSmoothing();
                resetHysteresisState();
                set({
                    minValues: Array(7).fill(1023),
                    maxValues: Array(7).fill(0)
                });
            }
        }),
        {
            name: 'glove-storage',
            partialize: (state) => ({ minValues: state.minValues, maxValues: state.maxValues }),
        }
    )
);