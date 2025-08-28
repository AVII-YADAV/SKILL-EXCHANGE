'use client'

import { useState, useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark')

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null
    if (savedTheme) {
      setTheme(savedTheme)
      document.documentElement.classList.toggle('dark', savedTheme === 'dark')
    } else {
      // Default to dark mode
      setTheme('dark')
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    }
  }, [])

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(newTheme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.classList.toggle('dark')
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        'h-10 w-10 p-0 relative overflow-hidden transition-all duration-300',
        'hover:bg-accent/50 focus:bg-accent/50 focus:outline-none',
        'group rounded-md border border-input bg-background',
        'hover:bg-accent hover:text-accent-foreground'
      )}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <div className="relative">
        <Sun
          className={cn(
            'h-5 w-5 transition-all duration-300',
            theme === 'light' ? 'rotate-0 scale-100' : '-rotate-90 scale-0'
          )}
        />
        <Moon
          className={cn(
            'absolute inset-0 h-5 w-5 transition-all duration-300',
            theme === 'dark' ? 'rotate-0 scale-100' : 'rotate-90 scale-0'
          )}
        />
        <span className="sr-only">Toggle theme</span>
      </div>
    </button>
  )
}
