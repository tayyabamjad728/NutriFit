import { createFileRoute } from '@tanstack/react-router';
import DietPlanner from '@/features/nutrifit/pages/DietPlanner';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/diet-planner')({ head: () => pageHead('Diet planner', 'Add foods with automatic estimated nutrition, review serving totals, and plan balanced meals.'), component: DietPlanner });
