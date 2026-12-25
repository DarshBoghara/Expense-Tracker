import { useEffect, useState } from 'react';

const STORAGE_KEY = 'theme';

const applyTheme = (isDark) => {
    document.documentElement.classList.toggle('dark', isDark);
    // Keep the phone's status bar / browser chrome in sync with the theme
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0a0a0a' : '#f8fafc');
};

/**
 * Shared light/dark theme state. The choice is remembered in localStorage;
 * on first visit it follows the device's system setting (see index.html).
 */
export const useTheme = () => {
    const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));

    useEffect(() => {
        applyTheme(isDark);
        localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
    }, [isDark]);

    const toggleTheme = () => setIsDark((prev) => !prev);

    return { isDark, toggleTheme };
};
