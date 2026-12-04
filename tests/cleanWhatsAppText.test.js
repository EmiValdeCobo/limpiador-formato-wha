import assert from 'node:assert/strict';
import { cleanWhatsAppText, cleanWhatsAppTextWithStats } from '../lib/cleanWhatsAppText.js';

// 1. Formato con corchetes
assert.equal(
  cleanWhatsAppText(
    '[10:32, 14/3/2024] Juan Pérez: Hola\n[10:33, 14/3/2024] Ana: A las 3:00 p. m.'
  ),
  'Hola\nA las 3:00 p. m.'
);

// 2. Formato con guion, sistema y líneas vacías sobrantes
assert.equal(
  cleanWhatsAppText(
    [
      '14/3/2024, 10:30 - Los mensajes y las llamadas están cifrados de extremo a extremo.',
      '14/3/2024, 10:31 - María se unió usando el enlace de invitación de este grupo',
      '',
      '14/3/2024, 10:32 - Juan: Bienvenida',
      '',
      '',
      '14/3/2024, 10:33 - María: ¡Gracias!',
    ].join('\n')
  ),
  'Bienvenida\n¡Gracias!'
);

// 3. Mensajes multilínea y espacio estrecho (\u202F) en 12h
assert.equal(
  cleanWhatsAppText(
    '[10:32\u202Fa.\u202Fm., 14/3/2024] Juan: Lista:\n- Pan\n- Leche\n\nAvísame\n\n[10:35\u202Fa.\u202Fm., 14/3/2024] Ana: Listo,\ngracias.'
  ),
  'Lista:\n- Pan\n- Leche\n\nAvísame\nListo,\ngracias.'
);

// 4. Fecha sin año (mensajes del año en curso), formato "[fecha, hora]"
assert.equal(
  cleanWhatsAppText(
    [
      '[25/11, 8:41 p. m.] Emiliano Jacobo: sabes esto',
      'https://limpiador-formato-wha.vercel.app/',
      '[25/11, 8:42 p. m.] Edu: tremenda tool',
    ].join('\n')
  ),
  'sabes esto\nhttps://limpiador-formato-wha.vercel.app/\ntremenda tool'
);

// 5. Texto sin encabezados reconocibles
const plain = 'Recordatorio: enviar informe.\nVersión 2024 - final.';
assert.equal(cleanWhatsAppText(plain), plain);

// --- Casos fijados antes del rediseño (comportamiento actual) ---
const fixed = [
  ['[14/3/24, 10:32:15] Ana: hola', 'hola'],
  ['[10:32, 14/3/2024] Ana: nota: comprar pan', 'nota: comprar pan'],
  ['‎[10:32, 14/3/2024] Ana: ‎hola', 'hola'],
  ['14/3/24, 10:32 - Ana: <Multimedia omitido>', '<Multimedia omitido>'],
  ['[10:32, 14/3/2024] Ana 🌸: hola', 'hola'],
  ['[10:32, 14/3/2024] +52 1 55 1234 5678: hola', 'hola'],
  ['14/3/24, 10:32 - Cambiaste el asunto a "X"\n14/3/24, 10:33 - Ana: ok', 'ok'],
  ['14/3/24, 3:05 p. m. - Ana: hola', 'hola'],
  ['', ''],
];
for (const [input, expected] of fixed) assert.equal(cleanWhatsAppText(input), expected, input);

// Estadísticas: mismo texto que cleanWhatsAppText y conteo de encabezados reconocidos
{
  const input = '[10:32, 14/3/2024] Juan: Hola\notra línea\n[10:33, 14/3/2024] Ana: Adiós';
  const r = cleanWhatsAppTextWithStats(input);
  assert.equal(r.text, cleanWhatsAppText(input));
  assert.equal(r.headers, 2);
  assert.equal(cleanWhatsAppTextWithStats(plain).headers, 0);
}

// Rendimiento: 10 000 líneas en menos de 1 s
{
  const big = Array.from({ length: 10000 }, (_, i) => `[10:${String(i % 60).padStart(2, '0')}, 14/3/2024] Ana: mensaje ${i}`).join('\n');
  const t = Date.now();
  assert.equal(cleanWhatsAppText(big).split('\n').length, 10000);
  assert.ok(Date.now() - t < 1000);
}

console.log('Todas las pruebas pasaron.');
