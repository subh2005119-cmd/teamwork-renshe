import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useState,
} from 'react';

const STORAGE_KEY = 'renshe-large-text';
const AccessibilityContext = createContext({
  largeText: false,
  toggleLargeText: () => {},
});

export function AccessibilityProvider({ children }: PropsWithChildren) {
  const [largeText, setLargeText] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.dataset.elderly = String(largeText);
    try {
      localStorage.setItem(STORAGE_KEY, String(largeText));
    } catch {
      /* Keep the preference active for this visit if storage is unavailable. */
    }
  }, [largeText]);

  return (
    <AccessibilityContext.Provider
      value={{
        largeText,
        toggleLargeText: () => setLargeText((value) => !value),
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function LargeTextToggle() {
  const { largeText, toggleLargeText } = useContext(AccessibilityContext);
  return (
    <button
      type="button"
      onClick={toggleLargeText}
      aria-pressed={largeText}
      className="gov-accessibility-toggle"
    >
      <span className="font-bold" aria-hidden="true">
        Aa
      </span>
      <span>大字模式{largeText ? '：开' : ''}</span>
    </button>
  );
}
