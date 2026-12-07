import { create } from 'zustand';

const ELDERLY_KEY = 'renshe_elderly_mode_v1';

interface UiState {
  isElderly: boolean;
  speechRate: number;
  dialectMode: 'mandarin-xingtai' | 'mandarin';
  toastMessage: string | null;
  calcModalOpen: boolean;
  calcInitialTab: 'pension' | 'unemployment' | 'retire';
  guideModalOpen: boolean;
  voiceModalOpen: boolean;
  printRecordId: string | null;
  toggleElderly: () => void;
  setSpeechRate: (rate: number) => void;
  setDialectMode: (mode: 'mandarin-xingtai' | 'mandarin') => void;
  showToast: (msg: string) => void;
  openCalcModal: (tab?: 'pension' | 'unemployment' | 'retire') => void;
  closeCalcModal: () => void;
  openGuideModal: () => void;
  closeGuideModal: () => void;
  openVoiceModal: () => void;
  closeVoiceModal: () => void;
  openPrintModal: (recordId: string) => void;
  closePrintModal: () => void;
}

function initElderly(): boolean {
  try {
    const saved = localStorage.getItem(ELDERLY_KEY) === 'true';
    document.documentElement.setAttribute('data-elderly', saved ? 'true' : 'false');
    return saved;
  } catch {
    return false;
  }
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>((set, get) => ({
  isElderly: initElderly(),
  speechRate: 0.85,
  dialectMode: 'mandarin-xingtai',
  toastMessage: null,
  calcModalOpen: false,
  calcInitialTab: 'pension',
  guideModalOpen: false,
  voiceModalOpen: false,
  printRecordId: null,

  toggleElderly: () => {
    const next = !get().isElderly;
    document.documentElement.setAttribute('data-elderly', next ? 'true' : 'false');
    localStorage.setItem(ELDERLY_KEY, String(next));
    set({ isElderly: next });
  },

  setSpeechRate: (rate) => set({ speechRate: rate }),
  setDialectMode: (mode) => set({ dialectMode: mode }),

  showToast: (msg) => {
    set({ toastMessage: msg });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toastMessage: null }), 3000);
  },

  openCalcModal: (tab = 'pension') => set({ calcModalOpen: true, calcInitialTab: tab }),
  closeCalcModal: () => set({ calcModalOpen: false }),
  openGuideModal: () => set({ guideModalOpen: true }),
  closeGuideModal: () => set({ guideModalOpen: false }),
  openVoiceModal: () => set({ voiceModalOpen: true }),
  closeVoiceModal: () => set({ voiceModalOpen: false }),
  openPrintModal: (recordId) => set({ printRecordId: recordId }),
  closePrintModal: () => set({ printRecordId: null }),
}));
