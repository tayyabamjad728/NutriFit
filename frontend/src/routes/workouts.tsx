import { createFileRoute } from '@tanstack/react-router';
import Workouts from '@/features/nutrifit/pages/Workouts';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/workouts')({ head: () => pageHead('Workouts', 'Explore strength, cardio, yoga, and home workouts with guided exercise sessions.'), component: Workouts });
