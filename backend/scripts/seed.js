import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pool } from '../src/db.js';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'seed', 'workouts.json');
const workouts = JSON.parse(readFileSync(file, 'utf8'));

try {
  for (const w of workouts) {
    await pool.query(
      `INSERT INTO workouts (id, name, category, difficulty, duration, calories, equipment, sets, repetitions, rest_time, description, instructions, safety_tip, image, exercises)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, category=EXCLUDED.category, difficulty=EXCLUDED.difficulty,
         duration=EXCLUDED.duration, calories=EXCLUDED.calories, equipment=EXCLUDED.equipment, sets=EXCLUDED.sets,
         repetitions=EXCLUDED.repetitions, rest_time=EXCLUDED.rest_time, description=EXCLUDED.description,
         instructions=EXCLUDED.instructions, safety_tip=EXCLUDED.safety_tip, image=EXCLUDED.image, exercises=EXCLUDED.exercises`,
      [w.id, w.name, w.category, w.difficulty, w.duration, w.calories, w.equipment, w.sets, String(w.repetitions), w.restTime,
       w.description, w.instructions, w.safetyTip || '', w.image, JSON.stringify(w.exercises)],
    );
  }
  console.log(`Seeded ${workouts.length} workouts.`);
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
