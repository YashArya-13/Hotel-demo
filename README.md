# MULBERRY Hotel Website

A React + Django REST Framework + PostgreSQL starter for Mulberry Hotel, Bailpokhra, Ramnagar, Nainital, Uttarakhand.

## Features
- Responsive hotel landing page
- Room types loaded from Django API
- Booking enquiry saved to PostgreSQL
- WhatsApp click-to-chat after successful submission
- Django admin for room and booking request management

## Requirements
- Python 3.11+
- Node.js 20+
- PostgreSQL 14+

## 1. PostgreSQL setup
Create a database named `mulberry_hotel` and note your PostgreSQL username/password.

## 2. Backend (Windows PowerShell)
```powershell
cd backend
py -3.11 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```
Edit `.env` with your PostgreSQL credentials and a strong SECRET_KEY.

```powershell
python manage.py makemigrations hotel
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```
Admin: http://127.0.0.1:8000/admin/

Add real room types in Django Admin. The room list will then appear on the React website.

## 3. Frontend (new PowerShell terminal)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
```
Edit `frontend/.env`: set `VITE_HOTEL_WHATSAPP` to the hotel's WhatsApp number with country code, digits only (India: 91 followed by 10-digit number).

```powershell
npm run dev
```
Website: http://localhost:5173/

## API
- `GET /api/rooms/`
- `POST /api/booking-requests/`

## Important before public launch
- Confirm written authorization from the hotel owner/management to publish its name, logo, photos, address and contact details.
- Replace all placeholder room details, prices, photographs and contact details with verified hotel information.
- Set DEBUG=False, a strong secret key, production ALLOWED_HOSTS, HTTPS, secure database credentials and production CORS settings.
- Add a privacy notice, terms, cancellation policy and customer grievance/contact information reviewed for the actual business.
- This starter records booking enquiries; it does not perform live room-inventory locking or guarantee availability. Staff must confirm each request.
- WhatsApp opens a prefilled message in the customer's WhatsApp app; it does not send automatically.
