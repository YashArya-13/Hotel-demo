# MULBERRY Hotel & Private Reserve Website

A fast, dynamic React + Vite + Bootstrap 5 web application for **Mulberry Hotel & Private Reserve**, Bailpokhra, Ramnagar, Nainital, Uttarakhand.

## Features
- **Zero-Backend Instant Loading**: Curated suites, authentic property photography, and interactive tools load immediately without API or database cold-starts.
- **Dynamic Suite Portfolio & Multi-Currency Pricing**: Filter rooms by category, switch currencies live (INR, USD, EUR, GBP, AED), and inspect suite details.
- **Interactive Estate Map & Safari Tracker**: Explore the property grounds and Jim Corbett safari zones (Dhikala, Bijrani, Jhirna, Durga Devi).
- **Dynamic Booking & Digital Stay Voucher**: Live folio estimator, validation, `localStorage` reservation persistence, printable stay voucher, `.ics` & Google Calendar sync, and direct WhatsApp Concierge launch.
- **Instant Sanctuary Concierge Assistant**: Client-side interactive chat concierge answering safari, travel, dining, wellness, and reservation queries.

## Requirements
- Node.js 20+

## Quick Start (Frontend)
```powershell
cd frontend
npm install
npm run dev
```
Open: http://localhost:5173/

To configure the hotel owner's WhatsApp number and optional live Gemini AI concierge key:
```powershell
Copy-Item .env.example .env
```
Edit `VITE_OWNER_WHATSAPP` (country code + digits only, e.g. `919548814363`) and optionally set `VITE_GEMINI_API_KEY` from Google AI Studio for live Gemini 2.5 Flash replies (works automatically offline with the built-in smart concierge engine when omitted).

## Production Build
```powershell
cd frontend
npm run build
```

## Automated Reservation PDF, EmailJS & Secure Serverless Delivery
- **Branded A4 PDF**: Generated client-side via `jsPDF` and `jspdf-autotable` in black, forest-green, and gold branding with initial status `Pending Confirmation`.
- **Secure Email + PDF Attachment (`/api/send-booking-pdf`)**: Runs on Vercel with sliding-window rate limiting, origin validation, honeypot + optional Cloudflare Turnstile verification, and duplicate-submission protection. Configure `SMTP_USER` / `SMTP_PASS` (Gmail App Password) or `RESEND_API_KEY` in Vercel Environment Variables.
- **EmailJS Support**: Optionally configure `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY` (plus `VITE_EMAILJS_ATTACHMENT_SUPPORTED=true` on a paid EmailJS attachment plan).
- **WhatsApp Integration**: Automatically prepares and launches Owner WhatsApp dispatch plus one-click customer PDF sharing.
