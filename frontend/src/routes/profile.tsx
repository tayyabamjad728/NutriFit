import { createFileRoute } from '@tanstack/react-router';
import Profile from '@/features/nutrifit/pages/Profile';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/profile')({ head: () => pageHead('My profile', 'Manage your NutriFit profile and personal wellness goals.'), component: Profile });
