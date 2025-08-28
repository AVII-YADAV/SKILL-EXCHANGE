'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Search, Filter, SlidersHorizontal, Star, DollarSign, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MatchCard } from '@/components/MatchCard'
import { apiClient } from '@/app/api/client'
import type { Match, SearchFilters } from '@/types'
import { cn } from '@/lib/utils'

const skillCategories = [
  'Programming',
  'Design',
  'Business',
  'Marketing',
  'Music',
  'Language',
  'Cooking',
  'Fitness',
  'Art',
  'Technology',
]

const priceRanges = [
  { label: 'Any Price', value: null },
  { label: 'Under $25/hr', value: 25 },
  { label: '$25-$50/hr', value: 50 },
  { label: '$50-$100/hr', value: 100 },
  { label: 'Over $100/hr', value: 101 },
]

const ratingFilters = [
  { label: 'Any Rating', value: null },
  { label: '4+ Stars', value: 4 },
  { label: '4.5+ Stars', value: 4.5 },
  { label: '5 Stars', value: 5 },
]

export default function MarketplacePage() {
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<SearchFilters>({})
  const [showFilters, setShowFilters] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  useEffect(() => {
    loadMatches()
  }, [currentPage, filters])

  const loadMatches = async () => {
    setLoading(true)
    try {
      const response = await apiClient.getMatches(filters, currentPage, 12)
      setMatches(response.data)
      setTotalPages(response.pagination.totalPages)
    } catch (error) {
      console.error('Failed to load matches:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    // In a real app, you'd debounce this and search through skills/descriptions
  }

  const handleFilterChange = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }))
    setCurrentPage(1)
  }

  const handleBookSession = (match: Match) => {
    // In a real app, this would open a booking modal
    console.log('Booking session with:', match.user.name)
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <section className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <h1 className="text-3xl font-bold text-foreground sm:text-4xl mb-4">
              Find Your Perfect Mentor
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Browse thousands of expert mentors across hundreds of skills. 
              Filter by expertise, price, and availability to find your ideal match.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Search and Filters */}
      <section className="border-b border-border/40 bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search skills, mentors, or topics..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter Toggle */}
            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4" />
                  <span>Filters</span>
                  <Badge variant="secondary" className="ml-1">
                    {Object.keys(filters).length}
                  </Badge>
                </div>
              </Button>
            </div>
          </div>

          {/* Expanded Filters */}
          <motion.div
            initial={false}
            animate={showFilters ? 'open' : 'closed'}
            variants={{
              open: { opacity: 1, height: 'auto' },
              closed: { opacity: 0, height: 0 },
            }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-6">
              {/* Skill Categories */}
              <div className="space-y-3">
                <h3 className="font-medium text-foreground">Skills</h3>
                <div className="flex flex-wrap gap-2">
                  {skillCategories.slice(0, 6).map((skill) => (
                    <Badge
                      key={skill}
                      variant={filters.skills?.includes(skill) ? 'default' : 'outline'}
                      className="cursor-pointer hover:bg-primary/10"
                      onClick={() => {
                        const currentSkills = filters.skills || []
                        const newSkills = currentSkills.includes(skill)
                          ? currentSkills.filter(s => s !== skill)
                          : [...currentSkills, skill]
                        handleFilterChange('skills', newSkills.length > 0 ? newSkills : undefined)
                      }}
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="space-y-3">
                <h3 className="font-medium text-foreground">Price Range</h3>
                <div className="space-y-2">
                  {priceRanges.map((range) => (
                    <label key={range.label} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="priceRange"
                        value={range.value || ''}
                        checked={filters.maxRate === range.value}
                        onChange={() => handleFilterChange('maxRate', range.value)}
                        className="text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-muted-foreground">{range.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Rating */}
              <div className="space-y-3">
                <h3 className="font-medium text-foreground">Rating</h3>
                <div className="space-y-2">
                  {ratingFilters.map((rating) => (
                    <label key={rating.label} className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        name="rating"
                        value={rating.value || ''}
                        checked={filters.minRating === rating.value}
                        onChange={() => handleFilterChange('minRating', rating.value)}
                        className="text-primary focus:ring-primary"
                      />
                      <span className="text-sm text-muted-foreground">{rating.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="space-y-3">
                <h3 className="font-medium text-foreground">Availability</h3>
                <div className="space-y-2">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filters.isOnline === true}
                      onChange={(e) => handleFilterChange('isOnline', e.target.checked ? true : undefined)}
                      className="text-primary focus:ring-primary"
                    />
                    <span className="text-sm text-muted-foreground">Online Now</span>
                  </label>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Results */}
      <section className="py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Results Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold text-foreground">
                {loading ? 'Loading...' : `${matches.length} mentors found`}
              </h2>
              {Object.keys(filters).length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters({})}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Clear all filters
                </Button>
              )}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Sort by:</span>
              <select
                value={filters.sortBy || 'recent'}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="text-sm border border-border rounded-md px-2 py-1 bg-background"
              >
                <option value="recent">Most Recent</option>
                <option value="rating">Highest Rated</option>
                <option value="rate">Price: Low to High</option>
              </select>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-full bg-muted" />
                      <div className="space-y-2">
                        <div className="h-4 w-24 bg-muted rounded" />
                        <div className="h-3 w-16 bg-muted rounded" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="h-3 w-full bg-muted rounded" />
                      <div className="h-3 w-3/4 bg-muted rounded" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Results Grid */}
          {!loading && (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {matches.map((match) => (
                <motion.div key={match.id} variants={itemVariants}>
                  <MatchCard
                    match={match}
                    onBook={handleBookSession}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Empty State */}
          {!loading && matches.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <div className="mx-auto max-w-md">
                <Search className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">
                  No mentors found
                </h3>
                <p className="text-muted-foreground mb-4">
                  Try adjusting your search criteria or filters to find more mentors.
                </p>
                <Button
                  variant="outline"
                  onClick={() => setFilters({})}
                >
                  Clear all filters
                </Button>
              </div>
            </motion.div>
          )}

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-12">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              >
                Previous
              </Button>
              
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = i + 1
                  return (
                    <Button
                      key={page}
                      variant={currentPage === page ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  )
                })}
              </div>

              <Button
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
