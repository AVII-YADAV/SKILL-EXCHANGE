export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  bio?: string
  skills: Skill[]
  availability: Availability[]
  rating: number
  totalSessions: number
  credits: number
  createdAt: string
  updatedAt: string
}

export interface Skill {
  id: string
  name: string
  category: string
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert'
  description?: string
}

export interface Availability {
  id: string
  dayOfWeek: number // 0-6 (Sunday-Saturday)
  startTime: string // HH:mm format
  endTime: string // HH:mm format
  timezone: string
}

export interface Match {
  id: string
  user: User
  skills: Skill[]
  hourlyRate: number
  rating: number
  totalSessions: number
  availability: Availability[]
  description: string
  tags: string[]
  isOnline: boolean
  lastActive: string
}

export interface Session {
  id: string
  matchId: string
  userId: string
  status: 'scheduled' | 'active' | 'completed' | 'cancelled'
  startTime: string
  endTime?: string
  duration: number // in minutes
  topic: string
  notes?: string
  rating?: number
  review?: string
  createdAt: string
  updatedAt: string
}

export interface Wallet {
  id: string
  userId: string
  balance: number
  credits: number
  transactions: Transaction[]
}

export interface Transaction {
  id: string
  walletId: string
  type: 'credit' | 'debit'
  amount: number
  description: string
  status: 'pending' | 'completed' | 'failed'
  createdAt: string
}

export interface Message {
  id: string
  sessionId: string
  senderId: string
  content: string
  type: 'text' | 'image' | 'file'
  timestamp: string
}

export interface VideoCall {
  sessionId: string
  localStream?: MediaStream
  remoteStream?: MediaStream
  isConnected: boolean
  isMuted: boolean
  isVideoOff: boolean
}

export interface WhiteboardData {
  sessionId: string
  strokes: Stroke[]
  currentStroke?: Stroke
}

export interface Stroke {
  id: string
  points: Point[]
  color: string
  width: number
  tool: 'pen' | 'eraser'
}

export interface Point {
  x: number
  y: number
  pressure?: number
}

export interface ApiResponse<T> {
  data: T
  message: string
  success: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface SearchFilters {
  skills?: string[]
  maxRate?: number
  minRating?: number
  availability?: {
    dayOfWeek?: number
    startTime?: string
    endTime?: string
  }
  isOnline?: boolean
  sortBy?: 'rating' | 'rate' | 'recent'
  sortOrder?: 'asc' | 'desc'
}

export interface OnboardingData {
  step: number
  skills: Skill[]
  availability: Availability[]
  bio: string
  hourlyRate: number
  isComplete: boolean
}

export interface Theme {
  mode: 'light' | 'dark'
  primary: string
  accent: string
}

export interface Notification {
  id: string
  userId: string
  type: 'session_request' | 'session_reminder' | 'payment' | 'system'
  title: string
  message: string
  isRead: boolean
  createdAt: string
}

export interface ErrorResponse {
  message: string
  code: string
  details?: Record<string, any>
}

// Form types
export interface LoginForm {
  email: string
  password: string
}

export interface SignupForm {
  name: string
  email: string
  password: string
  confirmPassword: string
}

export interface ProfileForm {
  name: string
  bio: string
  skills: Skill[]
  availability: Availability[]
  hourlyRate: number
}

export interface SessionBookingForm {
  matchId: string
  startTime: string
  duration: number
  topic: string
  notes?: string
}

// Component props
export interface ButtonProps {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link'
  size?: 'default' | 'sm' | 'lg' | 'icon'
  disabled?: boolean
  loading?: boolean
  children: React.ReactNode
  onClick?: () => void
  className?: string
}

export interface CardProps {
  children: React.ReactNode
  className?: string
  onClick?: () => void
  hover?: boolean
}

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}

export interface InputProps {
  label?: string
  placeholder?: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url'
  error?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

export interface AvatarProps {
  src?: string
  alt: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  fallback?: string
  className?: string
}
