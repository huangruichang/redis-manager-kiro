import { create } from 'zustand';
import { CommandResult } from '../api/terminalApi';

interface TerminalState {
    // Command history
    history: CommandResult[];
    historyIndex: number;

    // Current command
    currentCommand: string;

    // Execution state
    executing: boolean;

    // Actions
    addToHistory: (result: CommandResult) => void;
    setCurrentCommand: (command: string) => void;
    setExecuting: (executing: boolean) => void;
    navigateHistory: (direction: 'up' | 'down') => string;
    clearHistory: () => void;
    reset: () => void;
}

const initialState = {
    history: [],
    historyIndex: -1,
    currentCommand: '',
    executing: false,
};

export const useTerminalStore = create<TerminalState>((set, get) => ({
    ...initialState,

    addToHistory: (result) =>
        set((state) => ({
            history: [...state.history, result],
            historyIndex: -1,
        })),

    setCurrentCommand: (command) => set({ currentCommand: command }),

    setExecuting: (executing) => set({ executing }),

    navigateHistory: (direction) => {
        const state = get();
        const { history, historyIndex } = state;

        if (history.length === 0) return '';

        let newIndex = historyIndex;

        if (direction === 'up') {
            // Go back in history
            if (historyIndex === -1) {
                newIndex = history.length - 1;
            } else if (historyIndex > 0) {
                newIndex = historyIndex - 1;
            }
        } else {
            // Go forward in history
            if (historyIndex < history.length - 1) {
                newIndex = historyIndex + 1;
            } else {
                newIndex = -1;
                set({ historyIndex: newIndex });
                return '';
            }
        }

        set({ historyIndex: newIndex });
        return history[newIndex]?.command || '';
    },

    clearHistory: () => set({ history: [], historyIndex: -1 }),

    reset: () => set(initialState),
}));
