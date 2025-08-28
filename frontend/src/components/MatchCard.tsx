'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Star, Clock, DollarSign, MapPin, Video, MessageCircle, BookOpen } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import type { Match } from '@/types'
import { cn, formatCurrency, getInitials } from '@/lib/utils'

interface MatchCardProps {
  match: Match
  onBook?: (match: Match) => void
  className?: string
}

export function MatchCard({ match, onBook, className }: MatchCardProps) {
  const [isHovered, setIsHovered] = useState(false)

  const containerVariants = {
    initial: { scale: 1 },
    hover: { scale: 1.02 },
  }

  const imageVariants = {
    initial: { scale: 1 },
    hover: { scale: 1.05 },
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="initial"
      whileHover="hover"
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={cn('group cursor-pointer', className)}
    >
      <Card className="h-full overflow-hidden border-border/50 bg-card/50 backdrop-blur-sm transition-all duration-300 hover:border-primary/50 hover:shadow-lg">
        <CardHeader className="pb-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <motion.div variants={imageVariants}>
                <Avatar className="h-12 w-12 ring-2 ring-primary/20">
                  <AvatarImage src={match.user.avatar} alt={match.user.name} />
                  <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 text-primary">
                    {getInitials(match.user.name)}
                  </AvatarFallback>
                </Avatar>
              </motion.div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground truncate">
                  {match.user.name}
                </h3>
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  <span>{match.rating.toFixed(1)}</span>
                  <span>•</span>
                  <span>{match.totalSessions} sessions</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              {match.isOnline && (
                <div className="flex items-center space-x-1">
                  <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-xs text-green-500">Online</span>
                </div>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Skills */}
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-foreground">Skills</h4>
            <div className="flex flex-wrap gap-1">
              {match.skills.slice(0, 3).map((skill) => (
                <Badge
                  key={skill.id}
                  variant="secondary"
                  className="text-xs bg-primary/10 text-primary border-primary/20"
                >
                  {skill.name}
                </Badge>
              ))}
              {match.skills.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{match.skills.length - 3} more
                </Badge>
              )}
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-muted-foreground line-clamp-2">
            {match.description}
          </p>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center space-x-2 text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              <span>{formatCurrency(match.hourlyRate)}/hr</span>
            </div>
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Clock className="h-4 w-4" />
              <span>Available now</span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="pt-4">
          <div className="flex w-full space-x-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => onBook?.(match)}
            >
              <div className="flex items-center">
                <BookOpen className="mr-2 h-4 w-4" />
                <span>Book Session</span>
              </div>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="px-3"
              aria-label="Send message"
            >
              <MessageCircle className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="px-3"
              aria-label="Quick call"
            >
              <Video className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  )
}
