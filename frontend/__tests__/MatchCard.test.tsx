import { render, screen, fireEvent } from '@testing-library/react'
import { MatchCard } from '@/components/MatchCard'
import type { Match } from '@/types'

// Mock the MatchCard component dependencies
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  },
}))

const mockMatch: Match = {
  id: '1',
  user: {
    id: 'user1',
    email: 'john@example.com',
    name: 'John Doe',
    avatar: 'https://example.com/avatar.jpg',
    bio: 'Experienced developer with 5+ years in React and TypeScript.',
    skills: [
      { id: '1', name: 'React', category: 'Frontend', level: 'expert' },
      { id: '2', name: 'TypeScript', category: 'Programming', level: 'advanced' },
    ],
    availability: [
      { id: '1', dayOfWeek: 1, startTime: '09:00', endTime: '17:00', timezone: 'UTC' },
    ],
    rating: 4.8,
    totalSessions: 150,
    credits: 500,
    createdAt: '2024-01-01T00:00:00Z',
    updatedAt: '2024-01-01T00:00:00Z',
  },
  skills: [
    { id: '1', name: 'React', category: 'Frontend', level: 'expert' },
    { id: '2', name: 'TypeScript', category: 'Programming', level: 'advanced' },
  ],
  hourlyRate: 75,
  rating: 4.8,
  totalSessions: 150,
  availability: [
    { id: '1', dayOfWeek: 1, startTime: '09:00', endTime: '17:00', timezone: 'UTC' },
  ],
  description: 'Experienced developer specializing in modern web development with React and TypeScript.',
  tags: ['React', 'TypeScript', 'Web Development'],
  isOnline: true,
  lastActive: '2024-01-01T12:00:00Z',
}

describe('MatchCard', () => {
  const mockOnBook = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders mentor information correctly', () => {
    render(<MatchCard match={mockMatch} onBook={mockOnBook} />)

    // Check if mentor name is displayed
    expect(screen.getByText('John Doe')).toBeInTheDocument()

    // Check if skills are displayed
    expect(screen.getByText('React')).toBeInTheDocument()
    expect(screen.getByText('TypeScript')).toBeInTheDocument()

    // Check if rating is displayed
    expect(screen.getByText('4.8')).toBeInTheDocument()

    // Check if hourly rate is displayed
    expect(screen.getByText('$75.00/hr')).toBeInTheDocument()

    // Check if description is displayed
    expect(screen.getByText(/Experienced developer specializing/)).toBeInTheDocument()
  })

  it('shows online status when mentor is online', () => {
    render(<MatchCard match={mockMatch} onBook={mockOnBook} />)

    expect(screen.getByText('Online')).toBeInTheDocument()
  })

  it('does not show online status when mentor is offline', () => {
    const offlineMatch = { ...mockMatch, isOnline: false }
    render(<MatchCard match={offlineMatch} onBook={mockOnBook} />)

    expect(screen.queryByText('Online')).not.toBeInTheDocument()
  })

  it('calls onBook when Book Session button is clicked', () => {
    render(<MatchCard match={mockMatch} onBook={mockOnBook} />)

    const bookButton = screen.getByText('Book Session')
    fireEvent.click(bookButton)

    expect(mockOnBook).toHaveBeenCalledWith(mockMatch)
  })

  it('displays correct number of sessions', () => {
    render(<MatchCard match={mockMatch} onBook={mockOnBook} />)

    expect(screen.getByText('150 sessions')).toBeInTheDocument()
  })

  it('shows more skills indicator when there are more than 3 skills', () => {
    const matchWithManySkills = {
      ...mockMatch,
      skills: [
        { id: '1', name: 'React', category: 'Frontend', level: 'expert' },
        { id: '2', name: 'TypeScript', category: 'Programming', level: 'advanced' },
        { id: '3', name: 'Node.js', category: 'Backend', level: 'intermediate' },
        { id: '4', name: 'Python', category: 'Programming', level: 'beginner' },
      ],
    }

    render(<MatchCard match={matchWithManySkills} onBook={mockOnBook} />)

    expect(screen.getByText('+1 more')).toBeInTheDocument()
  })

  it('renders without onBook prop', () => {
    render(<MatchCard match={mockMatch} />)

    const bookButton = screen.getByText('Book Session')
    fireEvent.click(bookButton)

    // Should not throw error when onBook is not provided
    expect(bookButton).toBeInTheDocument()
  })

  it('applies custom className when provided', () => {
    const customClass = 'custom-card-class'
    render(<MatchCard match={mockMatch} onBook={mockOnBook} className={customClass} />)

    const cardElement = screen.getByText('John Doe').closest('.custom-card-class')
    expect(cardElement).toBeInTheDocument()
  })

  it('displays mentor avatar with fallback', () => {
    const matchWithoutAvatar = {
      ...mockMatch,
      user: { ...mockMatch.user, avatar: undefined },
    }

    render(<MatchCard match={matchWithoutAvatar} onBook={mockOnBook} />)

    // Should show initials as fallback
    expect(screen.getByText('JD')).toBeInTheDocument()
  })

  it('formats currency correctly', () => {
    const expensiveMatch = { ...mockMatch, hourlyRate: 150 }
    render(<MatchCard match={expensiveMatch} onBook={mockOnBook} />)

    expect(screen.getByText('$150.00/hr')).toBeInTheDocument()
  })

  it('handles zero sessions gracefully', () => {
    const newMentor = { ...mockMatch, totalSessions: 0 }
    render(<MatchCard match={newMentor} onBook={mockOnBook} />)

    expect(screen.getByText('0 sessions')).toBeInTheDocument()
  })
})
