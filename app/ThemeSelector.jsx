'use client';

import { useEffect, useState } from 'react';
import styles from './page.module.css';

const STORAGE_KEY = 'limpio-theme';
const OPTIONS = [
  { value: 'system', label: 'Sistema' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
];
// Igual que --bg de cada tema en globals.css
const THEME_COLOR = { light: '#f4f4f1', dark: '#131517' };

function readStored() {
  try {
    const t = localStorage.getItem(STORAGE_KEY);
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);

  const metas = document.querySelectorAll('meta[name="theme-color"]');
  metas.forEach((m) => {
    if (theme === 'system') {
      const dark = (m.getAttribute('media') || '').includes('dark');
      m.setAttribute('content', dark ? THEME_COLOR.dark : THEME_COLOR.light);
    } else {
      m.setAttribute('content', THEME_COLOR[theme]);
    }
  });
}

export default function ThemeSelector() {
  const [theme, setTheme] = useState('system');

  useEffect(() => {
    const stored = readStored();
    setTheme(stored);
    applyTheme(stored);
  }, []);

  const choose = (value) => {
    setTheme(value);
    applyTheme(value);
    try {
      if (value === 'system') localStorage.removeItem(STORAGE_KEY);
      else localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // Sin almacenamiento disponible: el tema solo dura esta visita.
    }
  };

  return (
    <fieldset className={styles.theme}>
      <legend className="visually-hidden">Tema</legend>
      {OPTIONS.map((o) => (
        <label key={o.value} className={styles.themeOption}>
          <input
            type="radio"
            name="theme"
            value={o.value}
            checked={theme === o.value}
            onChange={() => choose(o.value)}
          />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
}
