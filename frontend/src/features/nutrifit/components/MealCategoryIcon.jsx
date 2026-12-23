import { Apple, MoonStar, Sunrise, Utensils } from 'lucide-react';

const categoryIcons = {
  breakfast: { Icon: Sunrise, label: 'Breakfast', tone: 'breakfast' },
  lunch: { Icon: Utensils, label: 'Lunch', tone: 'lunch' },
  dinner: { Icon: MoonStar, label: 'Dinner', tone: 'dinner' },
  snack: { Icon: Apple, label: 'Snack', tone: 'snack' },
  snacks: { Icon: Apple, label: 'Snack', tone: 'snack' },
};

export default function MealCategoryIcon({ category, size = 'regular' }) {
  const item = categoryIcons[String(category || '').toLowerCase()] || categoryIcons.breakfast;
  const { Icon, label, tone } = item;

  return (
    <div className={`meal-category-icon meal-category-icon--${tone} meal-category-icon--${size}`} role="img" aria-label={`${label} category`}>
      <Icon aria-hidden="true" />
    </div>
  );
}
