// Custom commands for Cypress

Cypress.Commands.add('login', (email: string, password: string) => {
  cy.visit('/auth/login')
  cy.get('[data-testid="email-input"]').type(email)
  cy.get('[data-testid="password-input"]').type(password)
  cy.get('[data-testid="login-button"]').click()
  cy.url().should('include', '/dashboard')
})

Cypress.Commands.add('logout', () => {
  cy.get('[data-testid="user-menu"]').click()
  cy.get('[data-testid="logout-button"]').click()
  cy.url().should('include', '/auth/login')
})

Cypress.Commands.add('seedDatabase', () => {
  // Add database seeding logic here
  cy.log('Seeding database...')
})

Cypress.Commands.add('clearDatabase', () => {
  // Add database clearing logic here
  cy.log('Clearing database...')
})

// Override visit to handle authentication
Cypress.Commands.overwrite('visit', (originalFn, url, options) => {
  // Add any pre-visit logic here
  return originalFn(url, options)
})

// Custom command to wait for page load
Cypress.Commands.add('waitForPageLoad', () => {
  cy.get('[data-testid="page-loaded"]', { timeout: 10000 }).should('be.visible')
})

// Custom command to check if element is in viewport
Cypress.Commands.add('isInViewport', { prevSubject: true }, (subject) => {
  const bottom = Cypress.$(cy.state('window')).height()
  const rect = subject[0].getBoundingClientRect()

  expect(rect.top).to.be.lessThan(bottom)
  expect(rect.bottom).to.be.greaterThan(0)

  return subject
})

// Custom command to scroll to element
Cypress.Commands.add('scrollToElement', { prevSubject: true }, (subject) => {
  cy.wrap(subject).scrollIntoView()
  return subject
})

// Custom command to wait for network requests
Cypress.Commands.add('waitForNetworkIdle', (timeout = 1000) => {
  cy.wait(timeout)
})

// Custom command to check accessibility
Cypress.Commands.add('checkA11y', () => {
  cy.injectAxe()
  cy.checkA11y()
})

// Custom command to take screenshot with custom name
Cypress.Commands.add('takeScreenshot', (name: string) => {
  cy.screenshot(name, {
    capture: 'viewport',
    scale: true,
  })
})

// Custom command to mock API responses
Cypress.Commands.add('mockApi', (method: string, url: string, response: any) => {
  cy.intercept(method, url, response)
})

// Custom command to check if localStorage has item
Cypress.Commands.add('checkLocalStorage', (key: string, value?: string) => {
  cy.window().then((win) => {
    if (value) {
      expect(win.localStorage.getItem(key)).to.eq(value)
    } else {
      expect(win.localStorage.getItem(key)).to.not.be.null
    }
  })
})

// Custom command to set localStorage item
Cypress.Commands.add('setLocalStorage', (key: string, value: string) => {
  cy.window().then((win) => {
    win.localStorage.setItem(key, value)
  })
})

// Custom command to clear localStorage
Cypress.Commands.add('clearLocalStorage', () => {
  cy.window().then((win) => {
    win.localStorage.clear()
  })
})
