# Agenda Escolar - Padres y Maestros

School agenda application for communication between teachers and parents.

## Project Structure

```
├── src/
│   ├── modules/          # Business logic modules
│   │   ├── auth/         # Authentication module
│   │   ├── notifications/# Notifications module
│   │   ├── calendar/     # Calendar module
│   │   └── academic/     # Academic management module
│   ├── models/           # Data models
│   ├── routes/           # API routes
│   ├── middleware/       # Express middleware
│   └── index.ts          # Application entry point
├── tests/
│   ├── unit/             # Unit tests
│   ├── property/         # Property-based tests
│   └── setup.ts          # Test configuration
└── dist/                 # Compiled output
```

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Build the project:
```bash
npm run build
```

4. Run tests:
```bash
npm test
```

## Available Scripts

- `npm run build` - Compile TypeScript to JavaScript
- `npm run dev` - Run development server
- `npm test` - Run all tests
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report
- `npm run test:pbt` - Run only property-based tests

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with TypeORM
- **Authentication**: JWT with bcrypt
- **Testing**: Jest with fast-check for property-based testing

## Development

The project follows a modular architecture with four main modules:
1. Authentication - User login and authorization
2. Notifications - Teacher-parent communication
3. Calendar - School calendar management
4. Academic - Student, teacher, and course management
