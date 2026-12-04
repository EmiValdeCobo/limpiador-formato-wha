'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cleanWhatsAppTextWithStats } from '../lib/cleanWhatsAppText';
import ThemeSelector from './ThemeSelector';
import styles from './page.module.css';

// Todo vive en memoria: el chat nunca se guarda ni se envía.

const DEBOUNCE_MS = 150;
const COPIED_MS = 2000;
const UNDO_MS = 5000;

const EXAMPLE = [
  '[10:32, 14/3/2024] Juan Pérez: ¿Llegas a las 6?',
  '[10:33, 14/3/2024] Ana: Sí, voy saliendo.',
  'Llevo el pastel.',
  '[10:35, 14/3/2024] Juan Pérez: Perfecto, aquí te espero',
].join('\n');

function countLines(text) {
  return text ? text.split('\n').length : 0;
}

function plural(n, one, many) {
  return `${n.toLocaleString('es')} ${n === 1 ? one : many}`;
}

async function copyToClipboard(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Respaldo para contextos sin Clipboard API
  const el = document.createElement('textarea');
  el.value = text;
  el.setAttribute('readonly', '');
  el.style.position = 'fixed';
  el.style.opacity = '0';
  document.body.appendChild(el);
  el.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(el);
  if (!ok) throw new Error('copy failed');
}

export default function HomePage() {
  const [inputText, setInputText] = useState('');
  const [result, setResult] = useState({ text: '', headers: 0 });
  const [copied, setCopied] = useState(false);
  // Mensaje de estado: { tone: 'success' | 'warning' | 'error', text, undo? }
  const [notice, setNotice] = useState(null);
  const [undoText, setUndoText] = useState(null);

  const inputRef = useRef(null);
  const outputRef = useRef(null);
  const copiedTimer = useRef(null);
  const undoTimer = useRef(null);

  // Limpieza automática con debounce
  useEffect(() => {
    if (!inputText.trim()) {
      setResult({ text: '', headers: 0 });
      return undefined;
    }
    const id = setTimeout(() => setResult(cleanWhatsAppTextWithStats(inputText)), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [inputText]);

  useEffect(
    () => () => {
      clearTimeout(copiedTimer.current);
      clearTimeout(undoTimer.current);
    },
    []
  );

  const hasInput = inputText.trim() !== '';
  const hasOutput = result.text !== '';
  const noFormat = hasOutput && result.headers === 0;

  const handleCopy = useCallback(async () => {
    if (!result.text) return;
    try {
      await copyToClipboard(result.text);
      setCopied(true);
      setNotice({ tone: 'success', text: 'Texto copiado.' });
      clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => {
        setCopied(false);
        setNotice((n) => (n?.tone === 'success' ? null : n));
      }, COPIED_MS);
    } catch {
      setNotice({ tone: 'error', text: 'No se pudo copiar. Selecciona el texto y usa Ctrl+C.' });
      outputRef.current?.focus();
      outputRef.current?.select();
    }
  }, [result.text]);

  // Ctrl/Cmd + Enter copia el resultado desde cualquier parte
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleCopy();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleCopy]);

  const changeInput = (value) => {
    setInputText(value);
    setCopied(false);
    setNotice(null);
    setUndoText(null);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text) throw new Error('empty');
      changeInput(text);
    } catch {
      setNotice({ tone: 'warning', text: 'Usa Ctrl+V dentro del cuadro.' });
    }
    inputRef.current?.focus();
  };

  const handleExample = () => {
    changeInput(EXAMPLE);
    inputRef.current?.focus();
  };

  const handleClear = () => {
    const previous = inputText;
    setInputText('');
    setResult({ text: '', headers: 0 });
    setCopied(false);
    setUndoText(previous);
    setNotice({ tone: 'success', text: 'Chat borrado.', undo: true });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => {
      setUndoText(null);
      setNotice((n) => (n?.undo ? null : n));
    }, UNDO_MS);
    inputRef.current?.focus();
  };

  const handleUndo = () => {
    clearTimeout(undoTimer.current);
    if (undoText !== null) setInputText(undoText);
    setUndoText(null);
    setNotice(null);
    inputRef.current?.focus();
  };

  const inputLines = countLines(inputText);
  const outputLines = countLines(result.text);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <h1 className={styles.title}>
            limpio<span className={styles.dot}>.</span>
          </h1>
          <p className={styles.subtitle}>Quita fechas, horas y nombres de chats copiados de WhatsApp.</p>
          <p className={styles.privacy}>Todo ocurre en tu navegador. El chat no se envía ni se guarda.</p>
        </div>
        <ThemeSelector />
      </header>

      <main className={styles.grid}>
        <section className={styles.panel} aria-labelledby="input-label">
          <div className={styles.panelHead}>
            <label id="input-label" htmlFor="whatsapp-input" className={styles.label}>
              Chat original
            </label>
            {hasInput && <span className={styles.count}>{plural(inputLines, 'línea', 'líneas')}</span>}
          </div>

          <div className={styles.field}>
            <textarea
              id="whatsapp-input"
              ref={inputRef}
              className={styles.textarea}
              value={inputText}
              onChange={(e) => changeInput(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              aria-describedby="input-help"
            />
            {!inputText && (
              <div className={styles.empty}>
                <p id="input-help" className={styles.emptyText}>
                  Pega aquí un chat copiado de WhatsApp. Se limpia al momento.
                </p>
                <div className={styles.emptyActions}>
                  <button type="button" className={styles.secondary} onClick={handlePaste}>
                    Pegar
                  </button>
                  <button type="button" className={styles.textButton} onClick={handleExample}>
                    Probar con un ejemplo
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className={styles.actions}>
            <details className={styles.formats}>
              <summary>Formatos admitidos</summary>
              <ul>
                <li>
                  <code>[10:32, 14/3/2024] Ana: Hola</code>
                  <span>WhatsApp Web, iPhone y escritorio</span>
                </li>
                <li>
                  <code>14/3/24, 10:32 - Ana: Hola</code>
                  <span>Android y chats exportados</span>
                </li>
                <li>
                  <code>[25/11, 8:41 p. m.] Ana: Hola</code>
                  <span>Mensajes del año en curso</span>
                </li>
              </ul>
            </details>
            <button type="button" className={styles.textButton} onClick={handleClear} disabled={!inputText}>
              Borrar
            </button>
          </div>
        </section>

        <section className={styles.panel} aria-labelledby="output-label">
          <div className={styles.panelHead}>
            <label id="output-label" htmlFor="whatsapp-output" className={styles.label}>
              Texto limpio
            </label>
            {hasOutput && (
              <span className={styles.count}>
                {plural(outputLines, 'línea', 'líneas')}
                {result.headers > 0 && `, ${plural(result.headers, 'encabezado quitado', 'encabezados quitados')}`}
              </span>
            )}
          </div>

          <textarea
            id="whatsapp-output"
            ref={outputRef}
            className={`${styles.textarea} ${styles.output}`}
            value={result.text}
            readOnly
            placeholder="Aquí aparecerá el texto sin fechas ni nombres."
          />

          <div className={styles.copyBar}>
            <div className={styles.status} aria-live="polite">
              {noFormat && !notice && (
                <p className={styles.warning}>
                  No encontramos fechas ni nombres de WhatsApp. Revisa los formatos admitidos.
                </p>
              )}
              {notice && (
                <p className={styles[notice.tone]} role={notice.tone === 'error' ? 'alert' : undefined}>
                  {notice.text}
                  {notice.undo && undoText !== null && (
                    <>
                      {' '}
                      <button type="button" className={styles.inlineButton} onClick={handleUndo}>
                        Deshacer
                      </button>
                    </>
                  )}
                </p>
              )}
            </div>
            <button
              type="button"
              className={styles.primary}
              onClick={handleCopy}
              disabled={!hasOutput}
              aria-keyshortcuts="Control+Enter Meta+Enter"
            >
              {copied ? 'Copiado' : 'Copiar resultado'}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
