# **App Name**: InfraNexus

## Core Features:

- User Authentication: Secure signup and login for students and teachers with role-based access control using Firebase Authentication.
- Resource Management: Teachers can create, update, and delete resources (classrooms, labs) with details like capacity and room number.
- Session Scheduling: Teachers can open booking slots for resources, preventing overlapping sessions. Automated session expiration upon end time.
- Booking Management: Students can book seats in active sessions, with capacity checks to prevent overbooking. Limit one booking per student per session.
- Admin Panel: Teachers (admins) can block user accounts and delete fake teacher accounts. Access restricted to teachers only.
- Automated Resource Allocation: Automatically free resources upon session expiry using Firebase background functions. Session end times automatically clears bookings.
- Session Recommendation Tool: AI-powered feature that analyzes past resource utilization and booking patterns to recommend optimal session times to the instructors.

## Style Guidelines:

- Primary color: Deep Indigo (#4B0082) to evoke a sense of trust and intellect.
- Background color: Light gray (#F5F5F5) for a clean, neutral canvas.
- Accent color: Soft Lavender (#E6E6FA) to add a subtle, calming contrast.
- Body and headline font: 'Inter' sans-serif for a modern, neutral feel suitable for both headlines and body text.
- Use clean, minimalist icons for resources and actions. Icons should be easily understandable and consistent throughout the app.
- Mobile-first grid layout with a dashboard card layout. Sticky navbar and floating action buttons (FAB) for key actions.
- Subtle hover lift on cards, button ripple/scale feedback, page transitions (fade/slide), and loading skeletons.