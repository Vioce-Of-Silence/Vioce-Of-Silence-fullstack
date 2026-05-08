import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
    id: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
    createdAt: string;
}

interface AuthState {
    token: string | null;
    refreshToken: string | null;
    user: User | null;
    setAuth: (token: string, user: User, refreshToken?: string) => void;
    setToken: (token: string, refreshToken?: string) => void;
    logout: () => void;
    isAuthenticated: () => boolean;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set, get) => ({
            token: null,
            refreshToken: null,
            user: null,

            setAuth: (token, user, refreshToken) =>
                set({ token, user, refreshToken: refreshToken ?? null }),

            setToken: (token, refreshToken) =>
                set((state) => ({
                    token,
                    refreshToken: refreshToken ?? state.refreshToken,
                })),

            logout: () => set({ token: null, refreshToken: null, user: null }),

            isAuthenticated: () => !!get().token,
        }),
        {
            name: 'auth-storage',
        }
    )
);
