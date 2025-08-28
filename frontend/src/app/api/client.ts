import type { ApiResponse, PaginatedResponse, User, Match, Session, Wallet, SearchFilters } from '@/types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      })

      if (response.status === 401) {
        throw new Error('Unauthorized')
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.warn(`API request failed for ${endpoint}:`, error)
      throw error
    }
  }

  // Mock data generators
  private generateMockUser(): User {
    const names = ['Alice Johnson', 'Bob Smith', 'Carol Davis', 'David Wilson', 'Eva Brown']
    const skills = [
      { id: '1', name: 'JavaScript', category: 'Programming', level: 'expert' as const },
      { id: '2', name: 'React', category: 'Frontend', level: 'advanced' as const },
      { id: '3', name: 'Node.js', category: 'Backend', level: 'intermediate' as const },
    ]
    
    return {
      id: Math.random().toString(36).substr(2, 9),
      email: `${Math.random().toString(36).substr(2, 5)}@example.com`,
      name: names[Math.floor(Math.random() * names.length)],
      avatar: `https://images.unsplash.com/photo-${Math.floor(Math.random() * 1000000)}?w=150&h=150&fit=crop&crop=face`,
      bio: 'Passionate developer with years of experience in modern web technologies.',
      skills: skills.slice(0, Math.floor(Math.random() * 3) + 1),
      availability: [
        { id: '1', dayOfWeek: 1, startTime: '09:00', endTime: '17:00', timezone: 'UTC' },
        { id: '2', dayOfWeek: 2, startTime: '09:00', endTime: '17:00', timezone: 'UTC' },
      ],
      rating: 4.5 + Math.random() * 0.5,
      totalSessions: Math.floor(Math.random() * 100) + 10,
      credits: Math.floor(Math.random() * 1000) + 100,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  }

  private generateMockMatch(): Match {
    const user = this.generateMockUser()
    const skills = [
      { id: '1', name: 'JavaScript', category: 'Programming', level: 'expert' as const },
      { id: '2', name: 'React', category: 'Frontend', level: 'advanced' as const },
      { id: '3', name: 'TypeScript', category: 'Programming', level: 'intermediate' as const },
    ]
    
    return {
      id: Math.random().toString(36).substr(2, 9),
      user,
      skills: skills.slice(0, Math.floor(Math.random() * 3) + 1),
      hourlyRate: Math.floor(Math.random() * 100) + 25,
      rating: 4.0 + Math.random() * 1.0,
      totalSessions: Math.floor(Math.random() * 200) + 20,
      availability: user.availability,
      description: 'Experienced developer specializing in modern web development. I love helping others learn and grow their skills.',
      tags: ['JavaScript', 'React', 'TypeScript', 'Web Development'],
      isOnline: Math.random() > 0.5,
      lastActive: new Date().toISOString(),
    }
  }

  private generateMockSession(): Session {
    return {
      id: Math.random().toString(36).substr(2, 9),
      matchId: Math.random().toString(36).substr(2, 9),
      userId: Math.random().toString(36).substr(2, 9),
      status: 'scheduled' as const,
      startTime: new Date(Date.now() + Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      duration: [30, 60, 90][Math.floor(Math.random() * 3)],
      topic: 'JavaScript Fundamentals and Best Practices',
      notes: 'Focus on ES6+ features and modern development patterns.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  }

  private generateMockWallet(): Wallet {
    return {
      id: Math.random().toString(36).substr(2, 9),
      userId: Math.random().toString(36).substr(2, 9),
      balance: Math.floor(Math.random() * 1000) + 100,
      credits: Math.floor(Math.random() * 500) + 50,
      transactions: Array.from({ length: 10 }, (_, i) => ({
        id: Math.random().toString(36).substr(2, 9),
        walletId: Math.random().toString(36).substr(2, 9),
        type: Math.random() > 0.5 ? 'credit' as const : 'debit' as const,
        amount: Math.floor(Math.random() * 100) + 10,
        description: ['Session payment', 'Credit purchase', 'Refund', 'Bonus'][Math.floor(Math.random() * 4)],
        status: 'completed' as const,
        createdAt: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString(),
      })),
    }
  }

  // API methods with mock fallbacks
  async getMe(): Promise<ApiResponse<User>> {
    try {
      return await this.request<User>('/api/me')
    } catch (error) {
      return {
        data: this.generateMockUser(),
        message: 'Mock user data',
        success: true,
      }
    }
  }

  async getMatches(filters?: SearchFilters, page = 1, limit = 10): Promise<PaginatedResponse<Match>> {
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(filters?.skills && { skills: filters.skills.join(',') }),
        ...(filters?.maxRate && { maxRate: filters.maxRate.toString() }),
        ...(filters?.minRating && { minRating: filters.minRating.toString() }),
        ...(filters?.isOnline !== undefined && { isOnline: filters.isOnline.toString() }),
        ...(filters?.sortBy && { sortBy: filters.sortBy }),
        ...(filters?.sortOrder && { sortOrder: filters.sortOrder }),
      })
      
      return await this.request<PaginatedResponse<Match>>(`/api/matches?${queryParams}`)
    } catch (error) {
      const matches = Array.from({ length: limit }, () => this.generateMockMatch())
      return {
        data: matches,
        pagination: {
          page,
          limit,
          total: 100,
          totalPages: Math.ceil(100 / limit),
        },
      }
    }
  }

  async getSessions(page = 1, limit = 10): Promise<PaginatedResponse<Session>> {
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      })
      
      return await this.request<PaginatedResponse<Session>>(`/api/sessions?${queryParams}`)
    } catch (error) {
      const sessions = Array.from({ length: limit }, () => this.generateMockSession())
      return {
        data: sessions,
        pagination: {
          page,
          limit,
          total: 50,
          totalPages: Math.ceil(50 / limit),
        },
      }
    }
  }

  async getWallet(): Promise<ApiResponse<Wallet>> {
    try {
      return await this.request<Wallet>('/api/wallet')
    } catch (error) {
      return {
        data: this.generateMockWallet(),
        message: 'Mock wallet data',
        success: true,
      }
    }
  }

  async bookSession(sessionData: {
    matchId: string
    startTime: string
    duration: number
    topic: string
    notes?: string
  }): Promise<ApiResponse<Session>> {
    try {
      return await this.request<Session>('/api/sessions', {
        method: 'POST',
        body: JSON.stringify(sessionData),
      })
    } catch (error) {
      return {
        data: {
          id: Math.random().toString(36).substr(2, 9),
          matchId: sessionData.matchId,
          userId: Math.random().toString(36).substr(2, 9),
          status: 'scheduled' as const,
          startTime: sessionData.startTime,
          duration: sessionData.duration,
          topic: sessionData.topic,
          notes: sessionData.notes,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        message: 'Session booked successfully (mock)',
        success: true,
      }
    }
  }

  async endSession(sessionId: string): Promise<ApiResponse<Session>> {
    try {
      return await this.request<Session>(`/api/sessions/${sessionId}/end`, {
        method: 'POST',
      })
    } catch (error) {
      return {
        data: {
          id: sessionId,
          matchId: Math.random().toString(36).substr(2, 9),
          userId: Math.random().toString(36).substr(2, 9),
          status: 'completed' as const,
          startTime: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
          endTime: new Date().toISOString(),
          duration: 60,
          topic: 'Mock session',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        message: 'Session ended successfully (mock)',
        success: true,
      }
    }
  }

  async topupCredits(amount: number): Promise<ApiResponse<Wallet>> {
    try {
      return await this.request<Wallet>('/api/wallet/topup', {
        method: 'POST',
        body: JSON.stringify({ amount }),
      })
    } catch (error) {
      const wallet = this.generateMockWallet()
      wallet.credits += amount
      wallet.balance += amount
      
      return {
        data: wallet,
        message: 'Credits topped up successfully (mock)',
        success: true,
      }
    }
  }
}

export const apiClient = new ApiClient(API_URL)
