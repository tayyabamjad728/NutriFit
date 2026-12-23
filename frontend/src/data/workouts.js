import hiit01 from '@/assets/workouts/hiit-01.jpg';
import hiit02 from '@/assets/workouts/hiit-02.jpg';
import hiit03 from '@/assets/workouts/hiit-03.jpg';
import core01 from '@/assets/workouts/core-01.jpg';
import core03 from '@/assets/workouts/core-03.jpg';
import core04 from '@/assets/workouts/core-04.jpg';
import lower01 from '@/assets/workouts/lower-01.jpg';
import lower02 from '@/assets/workouts/lower-02.jpg';
import lower03 from '@/assets/workouts/lower-03.jpg';
import full02 from '@/assets/workouts/full-02.jpg';
import full03 from '@/assets/workouts/full-03.jpg';
import full04 from '@/assets/workouts/full-04.jpg';
import beginner01 from '@/assets/workouts/beginner-01.jpg';
import beginner03 from '@/assets/workouts/beginner-03.jpg';
import beginner04 from '@/assets/workouts/beginner-04.jpg';

export const workoutCategories = [
  'Strength Training',
  'Cardio',
  'Yoga',
  'Flexibility',
  'HIIT',
  'Core Training',
  'Lower Body',
  'Upper Body',
  'Full Body',
  'Beginner Workouts',
];

const workoutImages = {
  'strength-01': '/images/workouts/strength-01.webp',
  'strength-02': '/images/workouts/strength-02.webp',
  'strength-03': '/images/workouts/strength-03.webp',
  'cardio-01': '/images/workouts/cardio-01.webp',
  'cardio-02': '/images/workouts/cardio-02.webp',
  'cardio-03': '/images/workouts/cardio-03.webp',
  'yoga-01': '/images/workouts/yoga-01.webp',
  'yoga-02': '/images/workouts/yoga-02.webp',
  'yoga-04': '/images/workouts/yoga-04.webp',
  'flexibility-01': '/images/workouts/flexibility-01.webp',
  'flexibility-02': '/images/workouts/flexibility-02.webp',
  'flexibility-03': '/images/workouts/flexibility-03.webp',
  'hiit-01': hiit01,
  'hiit-02': hiit02,
  'hiit-03': hiit03,
  'core-01': core01,
  'core-03': core03,
  'core-04': core04,
  'lower-01': lower01,
  'lower-02': lower02,
  'lower-03': lower03,
  'upper-01': '/images/workouts/upper-01.webp',
  'upper-02': '/images/workouts/upper-02.webp',
  'upper-03': '/images/workouts/upper-03.webp',
  'full-02': full02,
  'full-03': full03,
  'full-04': full04,
  'beginner-01': beginner01,
  'beginner-03': beginner03,
  'beginner-04': beginner04,
};

const categoryProtocol = {
  'Strength Training': {
    warmUp: 'March gently for two minutes, then roll your shoulders and move your arms through a comfortable range.',
    coolDown: 'Walk easily for one minute, then gently stretch the chest, shoulders, and arms you used.',
  },
  Cardio: {
    warmUp: 'Start with two minutes of easy walking or very light pedaling, then gradually increase your pace.',
    coolDown: 'Reduce your pace for one minute and keep moving gently until your breathing settles.',
  },
  Yoga: {
    warmUp: 'Take slow breaths and gently move your shoulders, hips, and spine before settling into the pose.',
    coolDown: 'Release the pose slowly, rest in a comfortable position, and take several easy breaths.',
  },
  Flexibility: {
    warmUp: 'Walk or march gently for two minutes so your muscles feel warm before stretching.',
    coolDown: 'Come out of the stretch slowly and move the area through a comfortable, relaxed range.',
  },
  HIIT: {
    warmUp: 'March in place, circle your arms, and practice a few easy squats before starting the intervals.',
    coolDown: 'Walk slowly for one minute and let your breathing return toward normal before you sit down.',
  },
  'Core Training': {
    warmUp: 'Gently tilt your pelvis and take a few slow breaths while keeping your back comfortable.',
    coolDown: 'Release your core, roll onto your side, and take a short easy walk or gentle stretch.',
  },
  'Lower Body': {
    warmUp: 'March for two minutes, then practice a few comfortable hip hinges and shallow squats.',
    coolDown: 'Walk gently and stretch your calves and thighs without bouncing or forcing a range.',
  },
  'Upper Body': {
    warmUp: 'Circle your shoulders gently and move your arms through a comfortable range for two minutes.',
    coolDown: 'Relax your shoulders and gently stretch your chest and arms while breathing normally.',
  },
  'Full Body': {
    warmUp: 'March gently, roll your shoulders, and practice a few easy hip hinges before you begin.',
    coolDown: 'Walk slowly for one minute, then gently loosen the muscles you used.',
  },
  'Beginner Workouts': {
    warmUp: 'Begin with easy marching and small shoulder circles; keep the pace comfortable.',
    coolDown: 'Slow down gradually, breathe normally, and stretch only within a comfortable range.',
  },
};

const defineWorkout = workout => {
  const protocol = categoryProtocol[workout.category];

  return {
    ...workout,
    image: workoutImages[workout.id],
    exercises: [
      {
        name: 'Gentle warm-up',
        sets: 1,
        reps: '2 min',
        rest: 0,
        instructions: protocol.warmUp,
      },
      {
        name: workout.name,
        sets: workout.sets,
        reps: workout.repetitions,
        rest: workout.restTime,
        instructions: workout.instructions,
      },
      {
        name: 'Easy cool-down',
        sets: 1,
        reps: '1 min',
        rest: 0,
        instructions: protocol.coolDown,
      },
    ],
  };
};

export const workouts = [
  defineWorkout({ id: 'strength-01', name: 'Push-ups', category: 'Strength Training', difficulty: 'Beginner', duration: 15, calories: 100, equipment: 'No equipment', sets: 3, repetitions: 10, restTime: 45, description: 'Build chest, shoulder, and arm strength with a controlled bodyweight press.', instructions: 'Place your hands just wider than your shoulders. Keep your body in a straight line, lower your chest with control, then press back up.', safetyTip: 'Keep your wrists comfortable and elbows angled slightly back. Use an elevated surface or knees-down version if you cannot keep a steady body line.' }),
  defineWorkout({ id: 'strength-02', name: 'Dumbbell Bench Press', category: 'Strength Training', difficulty: 'Intermediate', duration: 20, calories: 140, equipment: 'Dumbbells and bench', sets: 4, repetitions: 10, restTime: 60, description: 'Strengthen your chest and triceps with a stable, controlled dumbbell press.', instructions: 'Lie on a stable bench with feet planted and dumbbells beside your chest. Press upward without locking your elbows, then lower slowly.', safetyTip: 'Choose a weight you can control and ask for a spotter when lifting heavy. Stop if your shoulders feel pinched or painful.' }),
  defineWorkout({ id: 'strength-03', name: 'Dumbbell Shoulder Press', category: 'Strength Training', difficulty: 'Intermediate', duration: 15, calories: 110, equipment: 'Dumbbells', sets: 3, repetitions: 12, restTime: 45, description: 'Develop shoulder strength with an overhead press and a steady torso.', instructions: 'Hold light dumbbells at shoulder height, brace your abdomen, press overhead, and lower slowly with your ribs stacked over your hips.', safetyTip: 'Use a pain-free range and avoid arching your lower back. Reduce the weight if you cannot keep your torso steady.' }),

  defineWorkout({ id: 'cardio-01', name: 'Running', category: 'Cardio', difficulty: 'Intermediate', duration: 30, calories: 300, equipment: 'No equipment', sets: 1, repetitions: '30 min', restTime: 0, description: 'Build endurance with a steady run at a comfortable, conversational effort.', instructions: 'Run tall with relaxed shoulders and short, comfortable strides. Keep an easy pace and slow to a walk whenever you need to recover.', safetyTip: 'Wear supportive shoes, choose a clear surface, and build time gradually. Stop for sharp pain, dizziness, or unusual shortness of breath.' }),
  defineWorkout({ id: 'cardio-02', name: 'Cycling', category: 'Cardio', difficulty: 'Intermediate', duration: 35, calories: 280, equipment: 'Bicycle', sets: 1, repetitions: '35 min', restTime: 0, description: 'Improve cardiovascular fitness with low-impact, steady-paced cycling.', instructions: 'Set the saddle so your knee stays softly bent at the bottom of each pedal stroke. Pedal smoothly at a conversational effort and relax your shoulders.', safetyTip: 'Check the bike setup and brakes before riding. Wear a helmet outdoors and lower resistance if your knees or hips become uncomfortable.' }),
  defineWorkout({ id: 'cardio-03', name: 'Jumping Jacks', category: 'Cardio', difficulty: 'Beginner', duration: 10, calories: 90, equipment: 'No equipment', sets: 4, repetitions: '30 sec', restTime: 30, description: 'Raise your heart rate with a simple full-body cardio movement.', instructions: 'Jump your feet apart as your arms rise overhead, then return to the center. Land softly with knees relaxed; step one foot at a time for a low-impact option.', safetyTip: 'Use a clear, nonslip surface and keep each landing quiet. Choose the step-out version if jumping is uncomfortable.' }),

  defineWorkout({ id: 'yoga-01', name: 'Downward Facing Dog', category: 'Yoga', difficulty: 'Beginner', duration: 8, calories: 45, equipment: 'Exercise mat', sets: 3, repetitions: '30 sec', restTime: 20, description: 'Open your shoulders and the backs of your legs in a foundational yoga pose.', instructions: 'From hands and knees, tuck your toes and lift your hips up and back. Press gently through your hands and keep your neck relaxed.', safetyTip: 'Keep a soft bend in your knees if needed and avoid forcing your heels down. Come out of the pose if your wrists or shoulders hurt.' }),
  defineWorkout({ id: 'yoga-02', name: 'Tree Pose', category: 'Yoga', difficulty: 'Beginner', duration: 6, calories: 30, equipment: 'Exercise mat', sets: 3, repetitions: '30 sec each side', restTime: 15, description: 'Practice balance and concentration with a gentle standing yoga pose.', instructions: 'Stand tall, place one foot against your opposite calf or inner thigh, and bring your hands together or overhead while looking at a steady point.', safetyTip: 'Do not press your foot against your knee. Stand beside a wall or chair for support and keep the lifted foot low if balance feels uncertain.' }),
  defineWorkout({ id: 'yoga-04', name: 'Warrior II Pose', category: 'Yoga', difficulty: 'Intermediate', duration: 10, calories: 55, equipment: 'Exercise mat', sets: 3, repetitions: '30 sec each side', restTime: 20, description: 'Build lower-body endurance and focus in a strong standing posture.', instructions: 'Step into a comfortable wide stance, bend your front knee over your ankle, extend both arms at shoulder height, and gaze over your front hand.', safetyTip: 'Keep the front knee tracking in the same direction as your toes. Shorten your stance if your hips or knees feel strained.' }),

  defineWorkout({ id: 'flexibility-01', name: 'Standing Hamstring Stretch', category: 'Flexibility', difficulty: 'Beginner', duration: 8, calories: 30, equipment: 'No equipment', sets: 2, repetitions: '30 sec each side', restTime: 15, description: 'Gently stretch the backs of your thighs with a standing hip hinge.', instructions: 'Place one heel forward with toes lifted, soften the standing knee, and hinge at your hips while keeping your back long.', safetyTip: 'Aim for a mild stretch rather than pain, and avoid rounding or bouncing. Hold a wall if you need help with balance.' }),
  defineWorkout({ id: 'flexibility-02', name: 'Butterfly Stretch', category: 'Flexibility', difficulty: 'Beginner', duration: 7, calories: 25, equipment: 'Exercise mat', sets: 2, repetitions: '40 sec', restTime: 15, description: 'Open your hips and inner thighs with a relaxed seated stretch.', instructions: 'Sit tall with the soles of your feet together. Let your knees fall outward naturally and hinge forward only as far as comfortable.', safetyTip: 'Do not push your knees toward the floor. Sit on a folded towel if your hips or back need extra support.' }),
  defineWorkout({ id: 'flexibility-03', name: 'Shoulder Stretch', category: 'Flexibility', difficulty: 'Beginner', duration: 6, calories: 20, equipment: 'No equipment', sets: 2, repetitions: '30 sec each arm', restTime: 10, description: 'Ease shoulder tension with a gentle cross-body stretch.', instructions: 'Bring one arm across your chest, support it with the other arm, keep the stretching shoulder relaxed, and breathe easily.', safetyTip: 'Keep the stretch gentle and do not pull on your elbow. Stop if you feel tingling, numbness, or sharp pain.' }),

  defineWorkout({ id: 'hiit-01', name: 'Burpees', category: 'HIIT', difficulty: 'Advanced', duration: 12, calories: 150, equipment: 'No equipment', sets: 4, repetitions: 8, restTime: 60, description: 'Combine a squat, plank, and return to standing for a challenging full-body interval.', instructions: 'Squat and place your hands on the floor, step or hop back to a strong plank, return your feet under you, then stand. Add a jump only if it feels controlled.', safetyTip: 'Use step-backs instead of jumping to reduce impact. Keep your abdomen braced and stop if your wrists, back, or knees become painful.' }),
  defineWorkout({ id: 'hiit-02', name: 'Mountain Climbers', category: 'HIIT', difficulty: 'Intermediate', duration: 12, calories: 130, equipment: 'Exercise mat', sets: 4, repetitions: '30 sec', restTime: 30, description: 'Train your core and cardio fitness with alternating knee drives from a strong plank.', instructions: 'Start in a high plank with shoulders over wrists. Drive one knee toward your chest, switch legs smoothly, and keep your hips steady.', safetyTip: 'Slow the pace or elevate your hands if your lower back sags. Keep wrists comfortable and stop if you feel joint pain.' }),
  defineWorkout({ id: 'hiit-03', name: 'Jump Squats', category: 'HIIT', difficulty: 'Advanced', duration: 10, calories: 125, equipment: 'No equipment', sets: 3, repetitions: 8, restTime: 60, description: 'Add a small, controlled jump to a squat for a short power interval.', instructions: 'Lower into a comfortable squat, swing your arms naturally, jump only as high as you can land softly, then reset before the next repetition.', safetyTip: 'Keep knees aligned over your toes and land quietly with bent knees. Replace the jump with a regular squat if impact is uncomfortable.' }),

  defineWorkout({ id: 'core-01', name: 'Forearm Plank', category: 'Core Training', difficulty: 'Intermediate', duration: 10, calories: 70, equipment: 'Exercise mat', sets: 3, repetitions: '20–30 sec', restTime: 30, description: 'Strengthen your core and shoulders with a steady forearm hold.', instructions: 'Place elbows beneath your shoulders and extend your legs behind you. Brace gently to keep a long line from head to heels while breathing normally.', safetyTip: 'End the hold when your hips sag or your back feels uncomfortable. Drop your knees to the mat to keep the position controlled.' }),
  defineWorkout({ id: 'core-04', name: 'Russian Twists', category: 'Core Training', difficulty: 'Intermediate', duration: 10, calories: 75, equipment: 'Exercise mat', sets: 3, repetitions: '12 total', restTime: 30, description: 'Train rotational core control with small, deliberate side-to-side turns.', instructions: 'Sit with knees bent and chest lifted, lean back slightly, and rotate your ribcage from side to side. Keep your feet on the floor for an easier version.', safetyTip: 'Move from your upper torso rather than yanking your arms. Keep the range small and stop if your lower back feels strained.' }),
  defineWorkout({ id: 'core-03', name: 'Leg Raises', category: 'Core Training', difficulty: 'Intermediate', duration: 12, calories: 85, equipment: 'Exercise mat', sets: 3, repetitions: 10, restTime: 45, description: 'Challenge your lower abdominals with controlled leg lifting and lowering.', instructions: 'Lie on your back with legs together. Lift them only as high as you can keep your lower back supported, then lower slowly.', safetyTip: 'Bend your knees or reduce the lowering range if your back arches. Stop if you feel back pain rather than abdominal effort.' }),

  defineWorkout({ id: 'lower-01', name: 'Reverse Lunges', category: 'Lower Body', difficulty: 'Intermediate', duration: 18, calories: 150, equipment: 'No equipment', sets: 3, repetitions: '8 each leg', restTime: 45, description: 'Strengthen your glutes and thighs with a controlled backward step.', instructions: 'Step one foot back, bend both knees within a comfortable range, keep your front foot planted, and push through it to return to standing.', safetyTip: 'Keep your front knee tracking over your toes and hold a wall for balance if needed. Use a smaller step if your knees feel uncomfortable.' }),
  defineWorkout({ id: 'lower-02', name: 'Glute Bridges', category: 'Lower Body', difficulty: 'Beginner', duration: 15, calories: 110, equipment: 'Exercise mat', sets: 3, repetitions: 12, restTime: 40, description: 'Activate your glutes and hamstrings with a controlled hip lift.', instructions: 'Lie with knees bent and feet planted hip-width apart. Press through your heels, lift your hips until your torso and thighs align, then lower slowly.', safetyTip: 'Keep your ribs relaxed and avoid arching your lower back at the top. Reduce the lift if you feel pressure in your back.' }),
  defineWorkout({ id: 'lower-03', name: 'Calf Raises', category: 'Lower Body', difficulty: 'Beginner', duration: 10, calories: 60, equipment: 'Wall for balance', sets: 3, repetitions: 15, restTime: 30, description: 'Strengthen your calves and ankles with a steady standing heel lift.', instructions: 'Stand tall with feet hip-width apart and fingertips near a wall. Rise onto the balls of your feet, pause briefly, then lower your heels slowly.', safetyTip: 'Use a wall or sturdy support and keep the motion smooth. Avoid bouncing or working through ankle pain.' }),

  defineWorkout({ id: 'upper-01', name: 'Tricep Dips', category: 'Upper Body', difficulty: 'Intermediate', duration: 12, calories: 90, equipment: 'Sturdy chair', sets: 3, repetitions: 8, restTime: 60, description: 'Strengthen the backs of your arms with a stable chair and a controlled range.', instructions: 'Use a sturdy chair against a wall, place hands beside your hips, move hips just in front of the seat, and bend elbows a little before pressing back up.', safetyTip: 'Keep your shoulders down and elbows pointing behind you. Use a shallow range; stop if your shoulders feel pinched or painful.' }),
  defineWorkout({ id: 'upper-02', name: 'Lateral Raises', category: 'Upper Body', difficulty: 'Intermediate', duration: 12, calories: 75, equipment: 'Dumbbells', sets: 3, repetitions: 12, restTime: 40, description: 'Target your side shoulders with light, controlled dumbbell raises.', instructions: 'Hold light dumbbells at your sides with soft elbows. Lift your arms to a comfortable height below or at shoulder level, then lower slowly.', safetyTip: 'Choose light weights and keep your shoulders relaxed. Do not swing the weights or raise through shoulder pain.' }),
  defineWorkout({ id: 'upper-03', name: 'Bent-Over Rows', category: 'Upper Body', difficulty: 'Intermediate', duration: 15, calories: 110, equipment: 'Dumbbells', sets: 3, repetitions: 10, restTime: 45, description: 'Strengthen your upper back and arms with a hinged dumbbell row.', instructions: 'Hold dumbbells, hinge at your hips with a long neutral back, pull the weights toward your ribs, then lower them with control.', safetyTip: 'Keep your abdomen gently braced and use a lighter load if your back rounds. Stop if you feel sharp back pain.' }),

  defineWorkout({ id: 'full-02', name: 'Inchworms', category: 'Full Body', difficulty: 'Intermediate', duration: 12, calories: 100, equipment: 'Exercise mat', sets: 3, repetitions: 6, restTime: 45, description: 'Combine mobility, core control, and upper-body strength in one flowing movement.', instructions: 'Hinge forward with soft knees, walk your hands out to a strong plank, pause briefly, then walk your hands back toward your feet and stand tall.', safetyTip: 'Keep your knees soft and move your hands only as far as you can maintain a steady trunk. Use a shorter walkout if your wrists or back are sensitive.' }),
  defineWorkout({ id: 'full-03', name: 'Thrusters', category: 'Full Body', difficulty: 'Intermediate', duration: 18, calories: 190, equipment: 'Dumbbells', sets: 3, repetitions: 8, restTime: 60, description: 'Link a squat and overhead press for a coordinated full-body exercise.', instructions: 'Hold light dumbbells at shoulder height, squat to a comfortable depth, stand firmly, then press overhead without arching your back.', safetyTip: 'Start with light weights and keep your ribs stacked over your hips. Skip the overhead press if it causes shoulder discomfort.' }),
  defineWorkout({ id: 'full-04', name: 'Bear Crawls', category: 'Full Body', difficulty: 'Advanced', duration: 10, calories: 120, equipment: 'Exercise mat', sets: 3, repetitions: '20 sec', restTime: 45, description: 'Train total-body coordination and core stability with a low controlled crawl.', instructions: 'Start on hands and knees, lift your knees slightly, and move the opposite hand and foot together in small steps while keeping your hips steady.', safetyTip: 'Take short steps and keep your spine neutral. Put your knees down between rounds or stop if your wrists or shoulders become painful.' }),

  defineWorkout({ id: 'beginner-01', name: 'Marching in Place', category: 'Beginner Workouts', difficulty: 'Beginner', duration: 8, calories: 45, equipment: 'No equipment', sets: 3, repetitions: '1 min', restTime: 30, description: 'Start moving gently with an easy, low-impact cardio exercise.', instructions: 'Stand tall and alternate lifting your knees to a comfortable height while swinging your arms at an easy pace.', safetyTip: 'Keep the steps low and use a wall or chair for balance if needed. Pause if you feel dizzy or unsteady.' }),
  defineWorkout({ id: 'beginner-03', name: 'Modified Push-ups', category: 'Beginner Workouts', difficulty: 'Beginner', duration: 10, calories: 60, equipment: 'Exercise mat', sets: 3, repetitions: 8, restTime: 45, description: 'Build pressing strength with a supportive knees-down push-up variation.', instructions: 'Start on hands and knees, walk your hands slightly forward, keep a straight line from head to knees, lower gently, and press back up.', safetyTip: 'Keep your abdomen gently braced and elbows angled back. Reduce the range or use a wall version if your wrists or shoulders hurt.' }),
  defineWorkout({ id: 'beginner-04', name: 'Basic Step-ups', category: 'Beginner Workouts', difficulty: 'Beginner', duration: 12, calories: 85, equipment: 'Low stable step', sets: 3, repetitions: '8 each leg', restTime: 30, description: 'Strengthen your legs and practice balance with a low, stable step.', instructions: 'Place one whole foot on a low step, press through it to stand, step down carefully, and alternate your leading leg.', safetyTip: 'Use a stable, nonslip step and hold a rail or wall if needed. Keep your whole foot on the step and stop if your knee feels painful.' }),
];