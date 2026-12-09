# Vespera Residences — Interactive 3D Architectural Showcase

An interactive 3D pre-completion showcase for **Vespera Residences**, a twin-tower waterfront residential development. Visitors can orbit the sculpted travertine-and-glass towers, switch lighting between Day, Sunset, and Night, select any floor directly on the 3D model, inspect 3D floor cutaways and apartment floor plans, explore 360° room panoramas, and book a private viewing with real SMTP email confirmation.

## Key Features

- **Interactive 3D Hero Scene (Three.js)**: Twin stepped residential towers (East Tower, 14 levels; West Tower, 12 levels) on a landscaped waterfront peninsula with an infinity reflection pool, timber boardwalk, and instanced promenade trees.
- **Day / Sunset / Night Lighting**: Dynamic sun angle, sky atmosphere, exponential horizon fog, interior window illumination, and promenade bollard lighting.
- **Interactive Floor Picker & Raycasting**: Hover or click directly on any tower level—or use the collapsible bottom control dock—to illuminate a floor and inspect its residence count and availability.
- **3D Floor Cutaway View**: Smoothly transitions the camera into an architectural cutaway view of the chosen floorplate, displaying individual apartments in 3D alongside a quick-spec card (type, area, bedrooms, bathrooms, balconies, and availability).
- **Detailed Apartment Floor Plan**: Precision interactive SVG CAD blueprint with room labels, dimensions, scale bar, room schedule hover highlighting, and direct booking triggers.
- **360° Spherical Room Tour**: Interactive Three.js WebGL 360° panorama viewer across three spaces (*Living + Kitchen*, *Master Bedroom*, *Sky Terrace*) with drag-to-look, zoom, room tabs, and material specification hotspots.
- **Private Viewing Booking & SMTP Email**: Validated booking form (`POST /api/book-viewing`) using Nodemailer over SMTP to send both the inquiry to the sales gallery and an automatic confirmation email to the visitor.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Three.js (`OrbitControls`, `RoomEnvironment`), Lucide Icons
- **Backend**: Node.js + Express (`server.ts`) + Nodemailer (SMTP)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your SMTP credentials (for example a Gmail address and 16-character App Password):
   ```bash
   cp .env.example .env
   ```
3. Run the development server (port 3000):
   ```bash
   npm run dev
   ```
4. Build for production and start:
   ```bash
   npm run build
   npm start
   ```

## Environment Variables

| Variable | Description |
| :--- | :--- |
| `SMTP_HOST` | SMTP server hostname (e.g. `smtp.gmail.com`) |
| `SMTP_PORT` | SMTP port (`465` for SSL/TLS, `587` for STARTTLS) |
| `SMTP_SECURE` | `"true"` for port 465, `"false"` for port 587 |
| `SMTP_USER` | Authenticated SMTP email username |
| `SMTP_PASS` | SMTP password or Gmail App Password |
| `CONTACT_RECIPIENT_EMAIL` | Destination email for incoming private viewing inquiries |

> Note: Never commit `.env` or real credentials to version control. When `SMTP_USER` and `SMTP_PASS` are omitted in local previews, `/api/book-viewing` validates and records the request gracefully without failing.

## Assets & Attribution

- **3D Geometry & Materials**: Procedurally generated in Three.js (`src/three/BuildingScene.tsx` and `src/three/proceduralTextures.ts`) using HTML5 Canvas PBR textures (Roman travertine, granite pavers, curtain wall lighting, water ripples, and radial contact shadows).
- **360° Panoramic Room Interiors & Dusk Exterior Render**: Custom architectural imagery generated for Vespera Residences stored under `src/assets/images/` (`pano_living_kitchen_*.jpg`, `pano_master_suite_*.jpg`, `pano_sky_terrace_*.jpg`, `vespera_architecture_exterior_*.jpg`).
