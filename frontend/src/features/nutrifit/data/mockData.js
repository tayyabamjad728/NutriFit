// A brand-new account starts empty. Real data comes from the server (see store.jsx).
export const emptyProfile = { name:'', email:'', age:'', gender:'Prefer not to say', height:'', weight:'', targetWeight:'', goal:'Stay fit & healthy', activity:'Moderately active', diet:'Balanced', concerns:'', allergies:'', exclusions:'', avatar:'', onboarded:false };
export const initialProfile = emptyProfile;
export const initialMeals = [];
export const initialReadings = [];
export const initialSleep = [];
// Template used only by the "Generate meal plan" button in the Diet Planner.
export const mealPlanTemplate = [
 { id:'m1', category:'Breakfast', name:'Banana & blueberry oats', calories:380, protein:16, carbs:58, fat:10, quantity:'1 bowl', date:'2026-11-28' },
 { id:'m2', category:'Lunch', name:'Grilled chicken quinoa bowl', calories:540, protein:42, carbs:52, fat:18, quantity:'1 bowl', date:'2026-11-28' },
 { id:'m3', category:'Dinner', name:'Salmon, rice & greens', calories:620, protein:38, carbs:62, fat:24, quantity:'1 plate', date:'2026-11-28' },
 { id:'m4', category:'Snacks', name:'Greek yogurt & berries', calories:300, protein:24, carbs:30, fat:10, quantity:'1 cup', date:'2026-11-28' },
];
export const weekly = [
 {day:'Mon',steps:6200,activity:42,weight:73.4,heart:72,sleep:7.1,calories:1920,water:1.8,bmi:24,workouts:1},
 {day:'Tue',steps:8400,activity:58,weight:73.2,heart:70,sleep:7.8,calories:2100,water:2.2,bmi:23.9,workouts:1},
 {day:'Wed',steps:7100,activity:48,weight:73.1,heart:73,sleep:6.9,calories:1850,water:2,bmi:23.9,workouts:0},
 {day:'Thu',steps:9200,activity:68,weight:72.9,heart:69,sleep:8.2,calories:1980,water:2.5,bmi:23.8,workouts:1},
 {day:'Fri',steps:7900,activity:54,weight:72.7,heart:71,sleep:7.4,calories:2040,water:2.1,bmi:23.7,workouts:0},
 {day:'Sat',steps:8542,activity:62,weight:72.5,heart:68,sleep:7.5,calories:1840,water:1.5,bmi:23.7,workouts:1},
 {day:'Sun',steps:6800,activity:45,weight:72.5,heart:70,sleep:8,calories:1950,water:2.3,bmi:23.7,workouts:0},
];
export const monthly = Array.from({length:4},(_,i)=>({day:`Week ${i+1}`,steps:6800+i*550,activity:40+i*7,weight:74-i*.5,heart:74-i*2,sleep:7+i*.2,calories:2100-i*70,water:1.7+i*.2,bmi:24.2-i*.2,workouts:2+i}));
