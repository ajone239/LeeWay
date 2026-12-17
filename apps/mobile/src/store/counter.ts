import { create, StateCreator } from 'zustand';
import { persist } from 'zustand/middleware';
import { Middleware, sharedStorage } from './persist';

type CounterState = {
    count: number;
    increment: () => void;
    decrement: () => void;
    reset: () => void;
};

const counterCreator: StateCreator<CounterState, Middleware> = (set) => ({
    count: 0,
    increment: () => set((s) => ({ count: s.count + 1 })),
    decrement: () => set((s) => ({ count: s.count - 1 })),
    reset: () => set(() => ({ count: 0 }))
});

const partialize = (s: CounterState) => ({ count: s.count });

export const useCounterStore = create<CounterState>()(
    persist(counterCreator, {
        name: 'counter-store',
        storage: sharedStorage,
        partialize,
        version: 1
    })
);
