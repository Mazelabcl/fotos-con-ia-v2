# AI Photo Studio - Multi-Workflow Platform

## Overview
The AI Photo Studio is a React web application designed for AI-powered image transformation, supporting multiple specialized workflows. Its core purpose is to provide users with tools to transform images, such as converting a person into an action figure or a character into a "Labubu" style. The platform aims to offer a versatile and customizable experience, catering to general transformations as well as niche creative needs, with a vision for client-specific branding and event-based deployments.

## User Preferences
- Simple, everyday language for communication
- Focus on functionality over technical details
- Progressive disclosure of features
- Clear visual feedback for all actions
- Client-specific customization requirements
- Configurable UI text labels rather than hardcoded Spanish text
- Generic, professional default text values for multi-client use

## System Architecture

### Workflow System
The application features a modular workflow system, accessible via a main menu.
- **Primer Version**: General-purpose AI photo transformation.
- **Bravecto Version**: Multiple prompt processing with parallel variations.
- **Aidentiy**: Professional workflow with database-backed global configuration, toggleable branding for downloads/shares, X/Y/Size positioning controls, and configurable prompts (1-10+). All settings persist across devices.
- **Action Figure Mode**: Specialized workflow for creating collectible action figure renderings.
- **Action Figure Enhanced**: Advanced mode with custom box packaging integration, positioning controls, and optional plastic overlay functionality.
- **Labubu Style**: Dual-mode character transformation with simple and enhanced packaging options.
- **Copilot Hybrid Mode**: Event-3 specific workflow that integrates Microsoft Copilot for action figure generation with fallback to complete internal workflow.
- **Form-Photo-Video**: Question-based workflow where users answer a configurable question (4 options), each answer triggers a specific AI prompt for image transformation, creates a composite with per-answer background/positioning, and generates a video using Kling v2.5 Turbo Pro. Features QR sharing with real-time video progress, async video generation with background polling, and full DB persistence.

### Core Features
- Webcam photo capture with live preview and auto-cropping to 9:16 aspect ratio.
- Image upload with drag-and-drop support, including QR code-based mobile upload with real-time sync.
- AI-powered subject detection using OpenAI vision API to identify photo subjects (men, women, groups, pets, etc.) with notification display.
- Intelligent prompt optimization system that enhances configurable base prompts with subject-specific additions to improve body proportions and aesthetic results while preserving custom prompt settings.
- Multiple AI model selection (Flux variants).
- Configurable prompt system with presets and custom prompts, with dynamic customization based on detected subjects.
- Side-by-side comparison view.
- Gallery of recent transformations.
- Real-time processing with progress indicators and creative Spanish-themed popup messages.
- Comprehensive configuration system for UI, experience settings, customizable background images, colors, and styles.
- Spanish language localization for main menu and workflow interfaces.
- Event Touchscreen interface optimized for vertical displays (1080x1920) with large buttons and clear visual feedback.
- Canvas-based image compositing for transformations like figure + box combinations.
- Visual positioning preview for enhanced workflows.
- **Copilot Integration**: Prompt selection interface with 3 AI transformation options (action figure, plasticine, plush toy) featuring thumbnails and touchscreen-optimized copy buttons for Microsoft Copilot workflow.

### Technical Stack
- **Frontend**: React, TypeScript, Wouter (routing), TailwindCSS, shadcn/ui.
- **Backend**: Express.js, TypeScript.
- **State Management**: TanStack Query for API state.
- **Image Processing**: Sharp for background replacement and image compositing.
- **Database**: PostgreSQL for configuration persistence (e.g., Bravecto configurations, event configurations), with localStorage as a fallback.

### Design Patterns
- **Modular Workflow System**: Allows for easy addition of new transformation modes, sharing common components (camera, upload, results) while enabling workflow-specific configurations.
- **Templating**: Template management system for branded packaging.
- **Image Composition Pipeline**: Supports complex transformations by combining multiple image processing steps.
- **Theming**: Implementable aesthetic overhauls (e.g., Ancient Greek, Space) with corresponding color schemes, UI terminology, and background elements.

## External Dependencies
- **Replicate API**: Primary AI transformation service, integrating with Flux models (Kontext Pro, Max, Dev, Schnell).
- **OpenAI GPT-Image-1**: Used for specific transformations like Labubu.
- **Microsoft Copilot**: Event-3 hybrid workflow for external action figure generation.
- **WebSockets**: Used for real-time mobile photo upload and synchronization.

## Recent Changes
- **Aidentiy Stability Audit & Fixes (Nov 6, 2025)**:
  - **CRITICAL FIXES for Event Production Stability**:
    - Increased Replicate API timeout from 5 to 10 minutes (120 attempts) to prevent premature timeout errors
    - Replaced Promise.all with Promise.allSettled for graceful partial failure handling - now shows successful images even if some fail
    - Added intelligent retry logic with exponential backoff (2 retries, 1s/2s delays) for transient API failures
    - Retry logic skips deterministic errors (408 timeout, 4xx) to avoid wasting time, only retries 5xx and 429
    - Increased webcam JPEG quality from 0.8 to 0.95 for better AI transformation results
    - Improved error messages in Spanish with detailed console logging for debugging
    - Added better user feedback showing partial results (e.g., "3 of 4 images processed successfully")
  - **Root Causes Identified**:
    - Processing getting stuck was due to 5-minute timeout (now 10 minutes)
    - One failed image crashing entire batch was due to Promise.all (now Promise.allSettled)
    - Transient network failures had no retry mechanism (now has 3 attempts with backoff)
    - Low webcam quality (0.8) was affecting AI model accuracy (now 0.95)
    - QR code upload working better because it uses higher quality images from phone camera
  - **Production Recommendations**:
    - Monitor processing telemetry to track timeout relief and partial result success
    - Test all capture methods (webcam, file upload, QR code) with various lighting conditions
    - Verify prompt configuration quality - wrong gender/character issues likely due to prompts needing tuning
- **Aidentiy Workflow Created (Nov 6, 2025)**:
  - New professional workflow cloned from Bravecto with database-first architecture
  - All configuration (prompts, branding images, positioning) stored in PostgreSQL for cross-device sync
  - Toggleable branding for downloads (with/without background+overlay) and shares (with/without background+overlay)
  - X/Y/Size positioning controls with quick presets (Top, Center, Bottom) and live preview
  - Configurable prompts (1-10+ prompts, default 4)
  - Smart canvas-based compositing respects brand toggles and positioning settings
  - JPEG quality set to 95 for high-quality downloads and shares
  - Zero localStorage usage - all images stored as base64 in database
  - Interface background (1080x1920), download branding (1200x1800), share branding (1200x1800)
- **Configurable QR Share Background (Nov 5, 2025)**:
  - Added configurable share background image upload in Bravecto configuration panel
  - Added Y position control (0-400px) to prevent covering logos on custom backgrounds
  - ShareYPosition persisted to database for cross-session consistency
  - ShareBackgroundImage stored in localStorage (large base64 data)
  - API endpoint validates and clamps Y position to ensure safe compositing
  - PolaroidComposer now accepts custom background (base64 or file path) and custom Y position
  - Default behavior maintained when no custom configuration is provided (existing background, 100px Y position)
- **Copilot Bugs Fixed (Aug 21, 2025)**:
  - Fixed aspect ratio distortion in Copilot mode by implementing proper image centering and scaling
  - Updated default prompts: Action Figure (detailed), Voxel Toy (cube-based), Crochet (amigurumi style)
  - Added new thumbnails for Copilot prompt selection interface
  - Fixed navigation bugs causing blank pages when switching between workflows
  - Improved upload error handling with better user feedback and recovery
  - Enhanced file input reliability with automatic cleanup and refresh
- **Copilot Hybrid Integration (Aug 21, 2025)**: Event-3 now supports Microsoft Copilot integration with dual-mode operation:
  - Hybrid Mode: Prompt selection → Copilot generation → Upload finished figure for box placement
  - Full Mode: Complete internal workflow fallback when Copilot exceeds 10-minute processing time
  - Touchscreen-optimized prompt interface with 3 options and visual thumbnails
  - One-click prompt copying with clipboard API and fallback support for older browsers
- Enhanced configuration persistence and backup system with localStorage fallback
- Client-specific configuration isolation for parallel event operations  
- Print functionality with cross-browser compatibility and fallback mechanisms
- Database-first configuration loading for remote operator support
```