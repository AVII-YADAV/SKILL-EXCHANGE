# SkillXchange Frontend

The Netflix of Skills - A modern, responsive web application for connecting learners with expert mentors worldwide.

## 🚀 Features

- **Modern Tech Stack**: Next.js 14, TypeScript, TailwindCSS, Framer Motion
- **Dark Mode**: Persistent theme toggle with localStorage
- **Responsive Design**: Mobile-first approach with beautiful animations
- **Real-time Features**: WebRTC video calls, live chat, collaborative whiteboard
- **AI Integration**: AI Coach for personalized learning guidance
- **Payment System**: Credit-based wallet with transaction history
- **Accessibility**: WCAG compliant with keyboard navigation and screen reader support

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: TailwindCSS + ShadCN UI
- **Animations**: Framer Motion
- **State Management**: Zustand
- **Forms**: React Hook Form + Zod validation
- **Icons**: Lucide React
- **Testing**: Jest + React Testing Library + Cypress

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd skillxchange-frontend
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Configure the following variables:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:3001
   NEXT_PUBLIC_SIGNALING_URL=ws://localhost:3001
   ```

4. **Start the development server**
   ```bash
   pnpm dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🏗 Project Structure

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API client and utilities
│   ├── coach/             # AI Coach page
│   ├── marketplace/       # Mentor marketplace
│   ├── onboarding/        # User onboarding flow
│   ├── session/           # Video call sessions
│   ├── wallet/            # Wallet and payments
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Landing page
├── components/            # Reusable components
│   ├── ui/               # ShadCN UI components
│   ├── MatchCard.tsx     # Mentor card component
│   ├── Navbar.tsx        # Navigation bar
│   ├── Footer.tsx        # Footer component
│   └── ThemeToggle.tsx   # Dark/light mode toggle
├── lib/                  # Utilities and configurations
│   ├── animations.css    # Custom animations
│   ├── design-tokens.css # CSS variables and tokens
│   └── utils.ts          # Utility functions
└── types/                # TypeScript type definitions
    └── index.ts          # Main type definitions
```

## 🎨 Design System

### Colors
- **Primary**: Blue gradient (#3B82F6 to #1D4ED8)
- **Secondary**: Purple accent (#8B5CF6)
- **Success**: Green (#10B981)
- **Warning**: Yellow (#F59E0B)
- **Error**: Red (#EF4444)

### Typography
- **Font**: Inter (Google Fonts)
- **Weights**: 400, 500, 600, 700
- **Sizes**: Responsive scale from 12px to 72px

### Spacing
- **Base unit**: 4px
- **Scale**: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128

### Animations
- **Duration**: 150ms, 300ms, 500ms
- **Easing**: ease-in-out, ease-out
- **Transitions**: Framer Motion for complex animations

## 🧪 Testing

### Unit Tests
```bash
pnpm test
```

### E2E Tests
```bash
pnpm cypress:open
```

### Type Checking
```bash
pnpm type-check
```

## 📱 Responsive Breakpoints

- **Mobile**: 320px - 768px
- **Tablet**: 768px - 1024px
- **Desktop**: 1024px - 1440px
- **Large Desktop**: 1440px+

## 🔧 Development

### Code Style
- **ESLint**: Next.js + TypeScript rules
- **Prettier**: Consistent code formatting
- **Husky**: Pre-commit hooks

### Git Workflow
1. Create feature branch from `main`
2. Make changes with descriptive commits
3. Run tests and linting
4. Create pull request
5. Code review and merge

### Performance
- **Bundle Analysis**: `pnpm build && pnpm analyze`
- **Lighthouse**: Automated performance testing
- **Core Web Vitals**: Optimized for all metrics

## 🚀 Deployment

### Vercel (Recommended)
1. Connect GitHub repository
2. Configure environment variables
3. Deploy automatically on push to main

### Docker
```bash
docker build -t skillxchange-frontend .
docker run -p 3000:3000 skillxchange-frontend
```

### Manual Deployment
```bash
pnpm build
pnpm start
```

## 🔐 Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | `http://localhost:3001` |
| `NEXT_PUBLIC_SIGNALING_URL` | WebRTC signaling server | `ws://localhost:3001` |
| `NEXT_PUBLIC_APP_URL` | Frontend URL | `http://localhost:3000` |

## 📊 Analytics

- **Google Analytics**: User behavior tracking
- **Sentry**: Error monitoring and performance
- **Hotjar**: User session recordings

## 🔒 Security

- **CSP**: Content Security Policy headers
- **HTTPS**: Secure connections only
- **Input Validation**: Zod schema validation
- **XSS Protection**: React's built-in protection
- **CSRF Protection**: Next.js CSRF tokens

## 🌐 Browser Support

- **Chrome**: 90+
- **Firefox**: 88+
- **Safari**: 14+
- **Edge**: 90+

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details

## 🆘 Support

- **Documentation**: [docs.skillxchange.com](https://docs.skillxchange.com)
- **Issues**: [GitHub Issues](https://github.com/skillxchange/frontend/issues)
- **Discord**: [Join our community](https://discord.gg/skillxchange)

## 🎯 Roadmap

- [ ] Advanced search filters
- [ ] Group sessions
- [ ] Mobile app
- [ ] AI-powered skill assessment
- [ ] Certification system
- [ ] Multi-language support
- [ ] Advanced analytics dashboard

---

Built with ❤️ by the SkillXchange team
