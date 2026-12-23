import { createFileRoute } from '@tanstack/react-router';
import AIMealPlanner from '@/features/nutrifit/pages/AIMealPlanner';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/ai-meal-planner')({ head: () => pageHead('AI meal planner', 'Create a personalised meal plan with clear allergy and food restriction checks.'), component: AIMealPlanner });
