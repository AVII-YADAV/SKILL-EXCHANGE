describe('Onboarding Flow', () => {
  beforeEach(() => {
    // Visit the onboarding page
    cy.visit('/onboarding')
  })

  it('should complete the onboarding flow successfully', () => {
    // Step 1: Skills Selection
    cy.get('[data-testid="onboarding-step-1"]').should('be.visible')
    cy.get('[data-testid="skill-checkbox-react"]').click()
    cy.get('[data-testid="skill-checkbox-typescript"]').click()
    cy.get('[data-testid="next-button"]').click()

    // Step 2: Availability Setup
    cy.get('[data-testid="onboarding-step-2"]').should('be.visible')
    cy.get('[data-testid="day-monday"]').click()
    cy.get('[data-testid="start-time"]').type('09:00')
    cy.get('[data-testid="end-time"]').type('17:00')
    cy.get('[data-testid="next-button"]').click()

    // Step 3: Bio and Rate
    cy.get('[data-testid="onboarding-step-3"]').should('be.visible')
    cy.get('[data-testid="bio-input"]').type('Experienced developer passionate about teaching React and TypeScript')
    cy.get('[data-testid="hourly-rate-input"]').type('75')
    cy.get('[data-testid="next-button"]').click()

    // Step 4: Review and Submit
    cy.get('[data-testid="onboarding-step-4"]').should('be.visible')
    cy.get('[data-testid="submit-button"]').click()

    // Should redirect to dashboard or show success message
    cy.url().should('include', '/dashboard')
    cy.get('[data-testid="success-message"]').should('be.visible')
  })

  it('should validate required fields', () => {
    // Try to proceed without selecting skills
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="error-message"]').should('be.visible')
    cy.get('[data-testid="error-message"]').should('contain', 'Please select at least one skill')

    // Select skills and proceed
    cy.get('[data-testid="skill-checkbox-react"]').click()
    cy.get('[data-testid="next-button"]').click()

    // Try to proceed without setting availability
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="error-message"]').should('contain', 'Please select at least one day')

    // Set availability and proceed
    cy.get('[data-testid="day-monday"]').click()
    cy.get('[data-testid="start-time"]').type('09:00')
    cy.get('[data-testid="end-time"]').type('17:00')
    cy.get('[data-testid="next-button"]').click()

    // Try to proceed without bio
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="error-message"]').should('contain', 'Bio is required')

    // Fill bio and proceed
    cy.get('[data-testid="bio-input"]').type('Test bio')
    cy.get('[data-testid="hourly-rate-input"]').type('50')
    cy.get('[data-testid="next-button"]').click()
  })

  it('should allow going back to previous steps', () => {
    // Complete step 1
    cy.get('[data-testid="skill-checkbox-react"]').click()
    cy.get('[data-testid="next-button"]').click()

    // Complete step 2
    cy.get('[data-testid="day-monday"]').click()
    cy.get('[data-testid="start-time"]').type('09:00')
    cy.get('[data-testid="end-time"]').type('17:00')
    cy.get('[data-testid="next-button"]').click()

    // Go back to step 1
    cy.get('[data-testid="back-button"]').click()
    cy.get('[data-testid="onboarding-step-1"]').should('be.visible')
    cy.get('[data-testid="skill-checkbox-react"]').should('be.checked')

    // Go back to step 2
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="onboarding-step-2"]').should('be.visible')
    cy.get('[data-testid="day-monday"]').should('be.checked')
  })

  it('should save progress to localStorage', () => {
    // Complete step 1
    cy.get('[data-testid="skill-checkbox-react"]').click()
    cy.get('[data-testid="skill-checkbox-typescript"]').click()
    cy.get('[data-testid="next-button"]').click()

    // Reload page
    cy.reload()

    // Should restore progress
    cy.get('[data-testid="onboarding-step-2"]').should('be.visible')
    cy.get('[data-testid="progress-indicator"]').should('contain', '2/4')
  })

  it('should handle network errors gracefully', () => {
    // Mock network error
    cy.intercept('POST', '/api/onboarding', { statusCode: 500 })

    // Complete onboarding
    cy.get('[data-testid="skill-checkbox-react"]').click()
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="day-monday"]').click()
    cy.get('[data-testid="start-time"]').type('09:00')
    cy.get('[data-testid="end-time"]').type('17:00')
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="bio-input"]').type('Test bio')
    cy.get('[data-testid="hourly-rate-input"]').type('50')
    cy.get('[data-testid="next-button"]').click()
    cy.get('[data-testid="submit-button"]').click()

    // Should show error message
    cy.get('[data-testid="error-message"]').should('be.visible')
    cy.get('[data-testid="error-message"]').should('contain', 'Failed to save onboarding data')
  })

  it('should be accessible', () => {
    // Check for proper ARIA labels
    cy.get('[data-testid="skill-checkbox-react"]').should('have.attr', 'aria-label')
    cy.get('[data-testid="bio-input"]').should('have.attr', 'aria-label')

    // Check keyboard navigation
    cy.get('body').tab()
    cy.focused().should('have.attr', 'data-testid', 'skill-checkbox-react')

    // Check screen reader support
    cy.get('[data-testid="onboarding-step-1"]').should('have.attr', 'role', 'region')
    cy.get('[data-testid="progress-indicator"]').should('have.attr', 'aria-live', 'polite')
  })

  it('should work on mobile devices', () => {
    // Set mobile viewport
    cy.viewport('iphone-x')

    // Should still be functional
    cy.get('[data-testid="skill-checkbox-react"]').should('be.visible')
    cy.get('[data-testid="skill-checkbox-react"]').click()
    cy.get('[data-testid="next-button"]').should('be.visible')
    cy.get('[data-testid="next-button"]').click()

    // Check responsive design
    cy.get('[data-testid="onboarding-container"]').should('have.css', 'padding-left', '16px')
    cy.get('[data-testid="onboarding-container"]').should('have.css', 'padding-right', '16px')
  })
})
