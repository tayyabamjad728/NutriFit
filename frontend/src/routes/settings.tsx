import { createFileRoute } from '@tanstack/react-router';
import Settings from '@/features/nutrifit/pages/Settings';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/settings')({ head: () => pageHead('Settings', 'Customize your notification, privacy, account, and appearance preferences.'), component: Settings });
