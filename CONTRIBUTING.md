# Contributing to ManzilMaps

Thank you for contributing to ManzilMaps!

## Getting Started

1. Fork the repository and clone your fork.
2. Copy `.env.example` to `.env` and `server/.env.example` to `server/.env`.
3. Install dependencies and initialize SQLite:
   ```bash
   npm install
   npm --prefix server install
   npm run prisma:setup
   ```
4. Create a feature branch:
   ```bash
   git checkout -b feat/your-change
   ```

## Quality Checks

Before opening a pull request, verify everything passes locally:

```bash
npm run verify
```

This runs TypeScript checks for both frontend and backend, unit tests, backend API integration tests, and the Vite production build.

## Pull Request Guidelines

- Keep changes focused and well-tested.
- Never commit `.env`, `server/.env`, or local `*.db` files.
- Update documentation in `README.md` or `docs/` if you add or change configuration or endpoints.
