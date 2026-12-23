import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { workoutCategories, workouts } from './workouts';

const generatedImageIds = new Set([
  'hiit-01', 'hiit-02', 'hiit-03',
  'core-01', 'core-03', 'core-04',
  'lower-01', 'lower-02', 'lower-03',
  'full-02', 'full-03', 'full-04',
  'beginner-01', 'beginner-03', 'beginner-04',
]);

const requiredFields = ['id', 'name', 'category', 'description', 'difficulty', 'duration', 'calories', 'equipment', 'instructions', 'sets', 'repetitions', 'restTime', 'image'];

function readWebpDimensions(filePath) {
  const image = readFileSync(filePath);
  let offset = 12;

  while (offset + 8 <= image.length) {
    const chunk = image.toString('ascii', offset, offset + 4);
    const chunkSize = image.readUInt32LE(offset + 4);
    const dataStart = offset + 8;

    if (chunk === 'VP8X' && chunkSize >= 10) {
      return {
        width: image.readUIntLE(dataStart + 4, 3) + 1,
        height: image.readUIntLE(dataStart + 7, 3) + 1,
      };
    }

    if (chunk === 'VP8L' && chunkSize >= 5) {
      const dimensions = image.readUInt32LE(dataStart + 1);
      return {
        width: (dimensions & 0x3fff) + 1,
        height: ((dimensions >> 14) & 0x3fff) + 1,
      };
    }

    if (chunk === 'VP8 ' && chunkSize >= 10) {
      return {
        width: image.readUInt16LE(dataStart + 6) & 0x3fff,
        height: image.readUInt16LE(dataStart + 8) & 0x3fff,
      };
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }

  throw new Error(`Could not read WebP dimensions from ${filePath}`);
}

function readJpegDimensions(filePath) {
  const image = readFileSync(filePath);
  const frameMarkers = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
  let offset = 2;

  while (offset + 4 <= image.length) {
    if (image[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    const marker = image[offset + 1];
    offset += 2;
    if (marker === 0xda || marker === 0xd9) break;

    const segmentLength = image.readUInt16BE(offset);
    if (frameMarkers.has(marker)) {
      return {
        height: image.readUInt16BE(offset + 3),
        width: image.readUInt16BE(offset + 5),
      };
    }
    offset += segmentLength;
  }

  throw new Error(`Could not read JPEG dimensions from ${filePath}`);
}

describe('Workout catalog', () => {
  it('contains exactly 30 unique workouts', () => {
    expect(workouts).toHaveLength(30);
    expect(new Set(workouts.map(workout => workout.id)).size).toBe(30);
    expect(new Set(workouts.map(workout => workout.name)).size).toBe(30);
    expect(new Set(workouts.map(workout => workout.instructions)).size).toBe(30);
  });

  it('contains exactly three workouts in each of the ten requested categories', () => {
    expect(workoutCategories).toHaveLength(10);
    for (const category of workoutCategories) {
      expect(workouts.filter(workout => workout.category === category)).toHaveLength(3);
    }
  });

  it('maps every workout to one unique local image file that exists', () => {
    expect(new Set(workouts.map(workout => workout.image)).size).toBe(30);
    const imageHashes = [];

    for (const workout of workouts) {
      expect(workout.image).toContain(workout.id);
      const isGenerated = generatedImageIds.has(workout.id);
      const filePath = isGenerated
        ? join(process.cwd(), 'src', 'assets', 'workouts', `${workout.id}.jpg`)
        : join(process.cwd(), 'public', 'images', 'workouts', `${workout.id}.webp`);
      expect(existsSync(filePath)).toBe(true);
      const dimensions = isGenerated ? readJpegDimensions(filePath) : readWebpDimensions(filePath);
      expect(dimensions.width / dimensions.height).toBeCloseTo(1.65, 2);
      imageHashes.push(createHash('sha256').update(readFileSync(filePath)).digest('hex'));
    }

    expect(new Set(imageHashes).size).toBe(30);
  });

  it('provides complete display and guided-session data for every workout', () => {
    for (const workout of workouts) {
      for (const field of requiredFields) {
        expect(workout[field], `${workout.name} is missing ${field}`).not.toBeUndefined();
      }
      expect(workout.safetyTip.trim(), `${workout.name} is missing a safety tip`).not.toBe('');
      expect(workout.exercises).toHaveLength(3);
      expect(workout.exercises[1].name).toBe(workout.name);
      for (const step of workout.exercises) {
        expect(step.instructions.trim(), `${workout.name} has an incomplete protocol step`).not.toBe('');
        expect(step.sets).toBeGreaterThan(0);
        expect(step.reps).toBeTruthy();
      }
    }
  });
});
