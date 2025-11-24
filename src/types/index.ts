export type AppRole = 'teacher' | 'student' | 'both';
export type RequestStatus = 'pending' | 'accepted' | 'rejected';
export type ClassStatus = 'scheduled' | 'completed' | 'cancelled';
export type GenderType = 'male' | 'female' | 'other' | 'prefer_not_to_say';

export interface Profile {
  id: string;
  name: string;
  email: string;
  gender: GenderType;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface TeacherDetails {
  id: string;
  user_id: string;
  skills: string[];
  charge_per_hour?: number;
  occupation?: string;
  bio?: string;
  rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
}

export interface StudentDetails {
  id: string;
  user_id: string;
  interests: string[];
  occupation?: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

export interface Availability {
  id: string;
  user_id: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  created_at: string;
}

export interface ConnectionRequest {
  id: string;
  from_user_id: string;
  to_user_id: string;
  role_requested: AppRole;
  status: RequestStatus;
  message?: string;
  created_at: string;
  updated_at: string;
}

export interface ScheduledClass {
  id: string;
  teacher_id: string;
  student_id: string;
  skill: string;
  scheduled_at: string;
  duration_minutes: number;
  status: ClassStatus;
  notes?: string;
  meeting_link?: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  room_id: string;
  from_user_id: string;
  to_user_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown> | null;
  read: boolean;
  created_at: string;
}