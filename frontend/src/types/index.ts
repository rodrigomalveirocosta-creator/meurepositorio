export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'COACH' | 'CLIENT';
  photoUrl?: string;
  age?: number;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  height?: number;
  weight?: number;
  objective?: string;
  inviteCode?: string;
  profile?: CoachProfile | ClientProfile;
}

export interface CoachProfile {
  id: string;
  bio?: string;
  specialties?: string[];
  isVerified: boolean;
  clients?: Client[];
}

export interface ClientProfile {
  id: string;
  coachId?: string;
  isActive: boolean;
  coach?: {
    id: string;
    user: Pick<User, 'id' | 'name' | 'email' | 'photoUrl' | 'inviteCode'>;
  };
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
    refreshToken: string;
  };
}

export interface TrainingProgram {
  id: string;
  name: string;
  description?: string;
  durationWeeks: number;
  difficultyLevel: string;
  trainingDays: TrainingDay[];
}

export interface TrainingDay {
  id: string;
  dayNumber: number;
  name: string;
  description?: string;
  restDay: boolean;
  exercises: DayExercise[];
}

export interface DayExercise {
  id: string;
  order: number;
  sets: number;
  reps?: number;
  timeSeconds?: number;
  restSeconds: number;
  rpe?: number;
  notes?: string;
  exercise: Exercise;
}

export interface Exercise {
  id: string;
  name: string;
  description?: string;
  category: string;
  equipment: string;
  videoUrl?: string;
  imageUrl?: string;
  muscleGroups: string[];
}

export interface ExerciseLog {
  id: string;
  completedSets: number;
  completedReps?: number;
  weightUsed?: number;
  rpe?: number;
  notes?: string;
  workoutDate: string;
  dayExercise: DayExercise & {
    exercise: Exercise;
  };
}

export interface DailyCheckin {
  id: string;
  energyLevel?: number;
  sleepQuality?: number;
  weight?: number;
  mood?: string;
  notes?: string;
  photoUrls?: string[];
  date: string;
  viewedByCoach: boolean;
}

export interface Conversation {
  id: string;
  participant: {
    id: string;
    name: string;
    photoUrl?: string;
    role: string;
  };
  lastMessage?: {
    id: string;
    content: string;
    messageType: string;
    senderId: string;
    createdAt: string;
  };
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  messageType: 'text' | 'image' | 'file';
  imageUrl?: string;
  fileUrl?: string;
  status: 'SENT' | 'DELIVERED' | 'READ';
  readAt?: string;
  createdAt: string;
  sender?: {
    id: string;
    name: string;
    photoUrl?: string;
  };
}

export interface BodyMeasurement {
  id: string;
  date: string;
  weight?: number;
  bodyFatPercentage?: number;
  chest?: number;
  waist?: number;
  hips?: number;
  arms?: number;
  thighs?: number;
  calves?: number;
  neck?: number;
  notes?: string;
}

export interface NutritionPlan {
  id: string;
  name: string;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFats: number;
  meals: Meal[];
}

export interface Meal {
  id: string;
  name: string;
  mealType: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  ingredients?: string;
  instructions?: string;
}

export interface DashboardStats {
  totalClients: number;
  activeClients: number;
  inactiveClients: number;
  activeTrainingPrograms: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}
