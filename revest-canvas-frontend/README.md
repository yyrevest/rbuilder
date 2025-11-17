# Revest Canvas

A modern page builder built with Next.js, TypeScript, and Craft.js.

## Features

- **Page Builder**: Drag-and-drop page building with Craft.js
- **Modern Stack**: Next.js 16, TypeScript, Tailwind CSS
- **Component Library**: HeroUI (formerly NextUI) for beautiful components
- **Responsive Design**: Mobile-first approach with Tailwind CSS

## Components

### Core Components

- **Document**: Top-level container for pages
- **Page**: Individual page with customizable size, padding, and background
- **Text**: Rich text component with typography controls

### Features

- **Drag & Drop**: Intuitive component placement
- **Live Editing**: Real-time property updates
- **Responsive**: Mobile-friendly design
- **Customizable**: Extensive styling options

## Getting Started

### Prerequisites

- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher (comes with Node.js)

To check your versions:
```bash
node --version
npm --version
```

### Installation

```bash
npm install
```

This will install all dependencies including:
- Next.js 16.0.0
- React 18.3.1
- TypeScript 5.x
- Craft.js 0.2.12
- HeroUI 2.8.5
- Chart.js 4.5.1
- And other dependencies (see `package.json`)

### Development

```bash
npm run dev
```

Open [http://localhost:3003](http://localhost:3003) to view the application.

**Note**: The app runs on port 3003 by default (configured in `package.json`).

### Build

```bash
npm run build
npm start
```

## Project Structure

```
src/
├── app/                 # Next.js app directory
│   ├── layout.tsx      # Root layout
│   ├── page.tsx        # Home page
│   └── globals.css     # Global styles
└── components/         # React components
    ├── Document.tsx    # Document container
    ├── Page.tsx        # Page component
    ├── Text.tsx        # Text component
    └── Main.tsx        # Main app component
```

## Technologies & Versions

- **Next.js**: 16.0.0 - React framework
- **React**: 18.3.1 - UI library
- **TypeScript**: 5.x - Type safety
- **Craft.js**: 0.2.12 - Page builder engine
- **HeroUI**: 2.8.5 - Component library (formerly NextUI)
- **Tailwind CSS**: 4.x - Utility-first CSS
- **Chart.js**: 4.5.1 - Chart library
- **Framer Motion**: 12.23.24 - Animations
- **Axios**: 1.13.1 - HTTP client

## Development

The project uses:

- **ESLint**: Code linting
- **TypeScript**: Type checking
- **Tailwind CSS**: Styling
- **HeroUI**: UI components

## License

Private project - All rights reserved.
