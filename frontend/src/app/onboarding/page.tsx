'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ArrowRight, ArrowLeft, User, Clock, DollarSign, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { Skill, Availability } from '@/types'

const steps = [
  { id: 1, title: 'Skills', icon: Star, description: 'What skills can you teach?' },
  { id: 2, title: 'Availability', icon: Clock, description: 'When are you available?' },
  { id: 3, title: 'Profile', icon: User, description: 'Tell us about yourself' },
  { id: 4, title: 'Pricing', icon: DollarSign, description: 'Set your hourly rate' },
]

const availableSkills: Skill[] = [
  { id: '1', name: 'React', category: 'Frontend', level: 'expert' },
  { id: '2', name: 'TypeScript', category: 'Programming', level: 'advanced' },
  { id: '3', name: 'Node.js', category: 'Backend', level: 'intermediate' },
  { id: '4', name: 'Python', category: 'Programming', level: 'expert' },
  { id: '5', name: 'UI/UX Design', category: 'Design', level: 'advanced' },
  { id: '6', name: 'Data Science', category: 'Analytics', level: 'intermediate' },
  { id: '7', name: 'Machine Learning', category: 'AI', level: 'expert' },
  { id: '8', name: 'DevOps', category: 'Infrastructure', level: 'advanced' },
]

const daysOfWeek = [
  { id: 0, name: 'Sunday', short: 'Sun' },
  { id: 1, name: 'Monday', short: 'Mon' },
  { id: 2, name: 'Tuesday', short: 'Tue' },
  { id: 3, name: 'Wednesday', short: 'Wed' },
  { id: 4, name: 'Thursday', short: 'Thu' },
  { id: 5, name: 'Friday', short: 'Fri' },
  { id: 6, name: 'Saturday', short: 'Sat' },
]

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedSkills, setSelectedSkills] = useState<Skill[]>([])
  const [availability, setAvailability] = useState<Availability[]>([])
  const [bio, setBio] = useState('')
  const [hourlyRate, setHourlyRate] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load saved progress from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('onboarding-progress')
    if (saved) {
      const data = JSON.parse(saved)
      setCurrentStep(data.step || 1)
      setSelectedSkills(data.skills || [])
      setAvailability(data.availability || [])
      setBio(data.bio || '')
      setHourlyRate(data.hourlyRate || '')
    }
  }, [])

  // Save progress to localStorage
  const saveProgress = () => {
    const data = {
      step: currentStep,
      skills: selectedSkills,
      availability,
      bio,
      hourlyRate,
    }
    localStorage.setItem('onboarding-progress', JSON.stringify(data))
  }

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1)
      saveProgress()
    }
  }

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
      saveProgress()
    }
  }

  const handleSkillToggle = (skill: Skill) => {
    setSelectedSkills(prev => 
      prev.find(s => s.id === skill.id)
        ? prev.filter(s => s.id !== skill.id)
        : [...prev, skill]
    )
  }

  const handleDayToggle = (dayId: number) => {
    setAvailability(prev => {
      const existing = prev.find(a => a.dayOfWeek === dayId)
      if (existing) {
        return prev.filter(a => a.dayOfWeek !== dayId)
      } else {
        return [...prev, {
          id: Math.random().toString(),
          dayOfWeek: dayId,
          startTime: '09:00',
          endTime: '17:00',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }]
      }
    })
  }

  const handleSubmit = async () => {
    setIsSubmitting(true)
    try {
      // In a real app, this would submit to the API
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      // Clear saved progress
      localStorage.removeItem('onboarding-progress')
      
      // Redirect to dashboard or show success
      window.location.href = '/marketplace'
    } catch (error) {
      console.error('Failed to submit onboarding:', error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return selectedSkills.length > 0
      case 2:
        return availability.length > 0
      case 3:
        return bio.trim().length > 0
      case 4:
        return hourlyRate.trim().length > 0 && !isNaN(Number(hourlyRate))
      default:
        return false
    }
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Complete Your Profile
          </h1>
          <p className="text-muted-foreground">
            Let's set up your mentor profile to help learners find you
          </p>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div className="flex items-center">
                  <div
                    className={`
                      flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors
                      ${currentStep >= step.id
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-muted-foreground text-muted-foreground'
                      }
                    `}
                  >
                    {currentStep > step.id ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <step.icon className="h-5 w-5" />
                    )}
                  </div>
                  <div className="ml-3">
                    <div className="text-sm font-medium text-foreground">{step.title}</div>
                    <div className="text-xs text-muted-foreground">{step.description}</div>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div className="w-8 h-px bg-border mx-4" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center">
                               {React.createElement(steps[currentStep - 1].icon, { className: "mr-2 h-5 w-5" })}
              {steps[currentStep - 1].title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Step 1: Skills */}
                {currentStep === 1 && (
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Select the skills you can teach. You can add more later.
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {availableSkills.map((skill) => (
                        <button
                          key={skill.id}
                          onClick={() => handleSkillToggle(skill)}
                          className={`
                            p-3 rounded-lg border text-left transition-all
                            ${selectedSkills.find(s => s.id === skill.id)
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border hover:border-primary/50'
                            }
                          `}
                        >
                          <div className="font-medium">{skill.name}</div>
                          <div className="text-sm text-muted-foreground capitalize">
                            {skill.category} • {skill.level}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Step 2: Availability */}
                {currentStep === 2 && (
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Select the days and times you're available for sessions.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {daysOfWeek.map((day) => {
                        const dayAvailability = availability.find(a => a.dayOfWeek === day.id)
                        return (
                          <div key={day.id} className="space-y-2">
                            <button
                              onClick={() => handleDayToggle(day.id)}
                              className={`
                                w-full p-3 rounded-lg border text-left transition-all
                                ${dayAvailability
                                  ? 'border-primary bg-primary/10 text-primary'
                                  : 'border-border hover:border-primary/50'
                                }
                              `}
                            >
                              <div className="font-medium">{day.name}</div>
                              {dayAvailability && (
                                <div className="text-sm text-muted-foreground">
                                  {dayAvailability.startTime} - {dayAvailability.endTime}
                                </div>
                              )}
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Step 3: Bio */}
                {currentStep === 3 && (
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Tell learners about your experience and teaching style.
                    </p>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Bio
                      </label>
                      <textarea
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="Share your experience, expertise, and what makes you a great mentor..."
                        className="w-full p-3 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                        rows={4}
                      />
                    </div>
                  </div>
                )}

                {/* Step 4: Pricing */}
                {currentStep === 4 && (
                  <div className="space-y-4">
                    <p className="text-muted-foreground">
                      Set your hourly rate for 1-on-1 sessions.
                    </p>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">
                        Hourly Rate (USD)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                          $
                        </span>
                        <Input
                          type="number"
                          value={hourlyRate}
                          onChange={(e) => setHourlyRate(e.target.value)}
                          placeholder="75"
                          className="pl-8"
                          min="10"
                          max="500"
                        />
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">
                        Recommended range: $25 - $200 per hour
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 1}
            className="flex items-center"
          >
            <div className="flex items-center">
              <ArrowLeft className="mr-2 h-4 w-4" />
              <span>Back</span>
            </div>
          </Button>

          <div className="flex items-center space-x-2">
            {currentStep < steps.length ? (
              <Button
                onClick={handleNext}
                disabled={!canProceed()}
                className="flex items-center"
              >
                <div className="flex items-center">
                  <span>Next</span>
                  <ArrowRight className="ml-2 h-4 w-4" />
                </div>
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={!canProceed() || isSubmitting}
                loading={isSubmitting}
                className="flex items-center"
              >
                <div className="flex items-center">
                  <span>{isSubmitting ? 'Submitting...' : 'Complete Setup'}</span>
                  <Check className="ml-2 h-4 w-4" />
                </div>
              </Button>
            )}
          </div>
        </div>

        {/* Progress Summary */}
        {selectedSkills.length > 0 && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Your Profile Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-foreground mb-2">Skills ({selectedSkills.length})</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedSkills.map((skill) => (
                      <Badge key={skill.id} variant="secondary">
                        {skill.name}
                      </Badge>
                    ))}
                  </div>
                </div>
                {availability.length > 0 && (
                  <div>
                    <h4 className="font-medium text-foreground mb-2">Availability</h4>
                    <div className="text-sm text-muted-foreground">
                      {availability.length} day(s) per week
                    </div>
                  </div>
                )}
                {bio && (
                  <div>
                    <h4 className="font-medium text-foreground mb-2">Bio</h4>
                    <div className="text-sm text-muted-foreground line-clamp-2">
                      {bio}
                    </div>
                  </div>
                )}
                {hourlyRate && (
                  <div>
                    <h4 className="font-medium text-foreground mb-2">Rate</h4>
                    <div className="text-sm text-muted-foreground">
                      ${hourlyRate}/hour
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
