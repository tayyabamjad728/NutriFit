import { createFileRoute } from '@tanstack/react-router';
import AIAssistant from '@/features/nutrifit/pages/AIAssistant';
import { pageHead } from '@/features/nutrifit/metadata';
export const Route = createFileRoute('/ai-assistant')({ head: () => pageHead('AI wellness assistant', 'Explore simulated wellness conversations about nutrition, exercise, hydration, and sleep.'), component: AIAssistant });
