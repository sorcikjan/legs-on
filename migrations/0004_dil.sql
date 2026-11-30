-- Díl a článek jsou samostatné entity (ROZHODNUTI.md 2026-11-30).
-- Shrnutí „V tomto díle probíráme“: JSON pole bodů. Připraví ho AI z audia nebo tvůrci,
-- na web jde jen to, co je uložené v administraci (uložení = schválení).
ALTER TABLE episodes ADD COLUMN summary_json TEXT;
