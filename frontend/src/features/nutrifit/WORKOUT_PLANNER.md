# NutriFit Workout Planner upgrade

## Modified and added files

- `src/data/workouts.js` — new standalone catalog with 50 workouts, 10 categories, complete exercise details, and reusable category artwork.
- `src/data/workouts.test.js` — validates the workout count, unique IDs and names, category counts, and required fields.
- `src/features/nutrifit/data/workoutFilters.js` — reusable category, search, difficulty, duration, and equipment filtering logic.
- `src/features/nutrifit/data/workoutFilters.test.js` — tests every category and filter rule, including combined filters.
- `src/features/nutrifit/pages/Workouts.jsx` — dynamic cards, filter controls, details modal, timer, exercise progression, and completion summary.
- `src/features/nutrifit/services/api.js` — `workoutService.getAll()` provides the backend-ready data boundary.
- `src/features/nutrifit/data/mockData.js` — removes the four superseded workout samples; other demo records are unchanged.
- `src/styles.css` — adds only the workout search and filter-select sizing needed by the new controls.
- `src/features/nutrifit/README.md` — updates the project structure and service handoff notes.
- `src/features/nutrifit/WORKOUT_PLANNER.md` — this workout list and testing guide.
- `AGENTS.md` — records the workout catalog/service boundary.
- `roadmap.md` — tracks the completed upgrade.

## All 50 workouts

### Strength Training
1. Push-ups
2. Dumbbell Bench Press
3. Dumbbell Shoulder Press
4. Bicep Curls
5. Bodyweight Squats

### Cardio
6. Running
7. Cycling
8. Jumping Jacks
9. High Knees
10. Stair Climbing

### Yoga
11. Downward Facing Dog
12. Tree Pose
13. Cobra Pose
14. Warrior II Pose
15. Child's Pose

### Flexibility
16. Standing Hamstring Stretch
17. Butterfly Stretch
18. Shoulder Stretch
19. Standing Quad Stretch
20. Seated Forward Bend

### HIIT
21. Burpees
22. Mountain Climbers
23. Jump Squats
24. Skater Jumps
25. Fast Feet

### Core Training
26. Forearm Plank
27. Bicycle Crunches
28. Leg Raises
29. Russian Twists
30. Dead Bug

### Lower Body
31. Reverse Lunges
32. Glute Bridges
33. Calf Raises
34. Bulgarian Split Squats
35. Wall Sit

### Upper Body
36. Tricep Dips
37. Lateral Raises
38. Bent-Over Rows
39. Wall Push-ups
40. Front Raises

### Full Body
41. Jumping Lunges
42. Inchworms
43. Thrusters
44. Bear Crawls
45. Squat to Press

### Beginner Workouts
46. Marching in Place
47. Standing Knee Raises
48. Modified Push-ups
49. Basic Step-ups
50. Gentle Full Body Stretch

## Filtering

- **All workouts** restores the complete catalog; each category button shows only that category's five workouts.
- **Search** matches workout names case-insensitively and ignores leading/trailing spaces.
- **Difficulty** offers Beginner, Intermediate, and Advanced.
- **Duration** offers 10 minutes or less, 11–20 minutes, 21–30 minutes, and over 30 minutes.
- **Equipment** options are generated from the catalog, so future backend equipment values appear automatically.
- Filters combine, the result count updates immediately, and **Clear all filters** restores every default.
- Cards and calorie estimates are rendered dynamically with `map()`; estimates are marked approximate because energy expenditure varies between individuals.

## Guided workout testing

1. Open **Workouts** in the existing sidebar.
2. Confirm the catalog shows **50 of 50 workouts found**.
3. Click each of the 10 category buttons and confirm five cards appear.
4. Search `push-up`; confirm Push-ups, Wall Push-ups, and Modified Push-ups appear.
5. Try Advanced difficulty, the 21–30 minute duration, and Dumbbells equipment separately.
6. Combine filters, then select **Clear all filters**.
7. Select **View details** on any card and review its image, instructions, equipment, sets, repetitions, rest, and approximate calories.
8. Select **Start workout**; test **Pause** and **Resume** and confirm the timer stops and continues.
9. Use **Complete & next exercise** for the warm-up and featured exercise, mark the cool-down complete, and select **Finish workout**.
10. Confirm the completion summary shows elapsed time, 3/3 exercises, and approximate calories.
11. Repeat at desktop, tablet, and mobile widths and check that the existing navigation remains available.

Automated verification:

```sh
bunx vitest run src/data/workouts.test.js src/features/nutrifit/data/workoutFilters.test.js src/features/nutrifit/data/health.test.js src/test/app-routing.test.tsx
```

The upgrade passed 23 automated tests plus browser checks for all 50 cards, all 10 categories, every filter, details, timer controls, exercise progression, completion, navigation, and desktop/tablet/mobile layouts without runtime errors or horizontal overflow.

## Replacing sample data with a backend API

The page does not import the sample catalog directly. It calls `workoutService.getAll()` in `src/features/nutrifit/services/api.js`.

Replace only that method when the backend endpoint is ready:

```js
export const workoutService = {
  async getAll() {
    const response = await apiClient.get('/workouts');
    return response.data;
  },
};
```

Each returned workout should keep the fields documented in `src/data/workouts.js`: `id`, `name`, `category`, `description`, `difficulty`, `duration`, `calories`, `equipment`, `instructions`, `sets`, `repetitions`, `restTime`, `image`, and `exercises`. Each exercise uses `name`, `sets`, `reps`, `rest`, and `instructions`.

There is no 50-item slice or hardcoded card list. The service result is mapped directly, so a future response with more than 50 workouts renders all returned items. Keep the ten requested category buttons or generate them from backend categories if the catalog later expands beyond them.
