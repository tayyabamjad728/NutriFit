// One place for the choices used by onboarding, profile and the diet planner.
export const GENDER_OPTIONS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];
export const GOAL_OPTIONS = ['Stay fit & healthy', 'Lose weight', 'Gain weight', 'Build muscle', 'Maintain weight', 'Improve endurance'];
export const ACTIVITY_OPTIONS = ['Sedentary', 'Lightly active', 'Moderately active', 'Very active'];
export const DIET_OPTIONS = ['Balanced', 'Vegetarian', 'Vegan', 'Eggetarian', 'Pescatarian'];

// planner goals (what the AI planner and the targets calculator understand)
export const PLANNER_GOALS = ['Weight Loss', 'Weight Gain', 'Muscle Building', 'Weight Maintenance', 'General Fitness'];
export const PLANNER_DIETS = ['Non-Vegetarian', 'Vegetarian', 'Vegan', 'Eggetarian', 'Pescatarian', 'Other'];
export const COMMON_ALLERGIES = ['Peanuts', 'Dairy', 'Eggs', 'Seafood', 'Gluten', 'Soy', 'Tree nuts'];

export const profileGoalToPlanner = goal => ({ 'Lose weight': 'Weight Loss', 'Gain weight': 'Weight Gain', 'Build muscle': 'Muscle Building', 'Maintain weight': 'Weight Maintenance', 'Stay fit & healthy': 'General Fitness', 'Improve endurance': 'General Fitness' }[goal] || 'General Fitness');
export const profileDietToPlanner = diet => (PLANNER_DIETS.includes(diet) ? diet : 'Non-Vegetarian'); // "Balanced" = no special diet
