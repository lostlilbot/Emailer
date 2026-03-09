# Active Context: Auto Mailer Application

## Current State

**Project Status**: ✅ Auto Mailer App Complete

The application is a personal email sending tool that sends emails one at a time with a 2-minute interval between each.

## Recently Completed

- [x] Set up Next.js 16 with nodemailer for Gmail SMTP
- [x] Created API route for sending emails at `/api/send-email`
- [x] Built the AutoMailer UI component with:
  - Text input for recipient list (one email per line)
  - Email subject and body composition
  - HTML or plain text formatting options
  - PDF attachment upload functionality
  - Start/Pause/Resume/Stop controls
  - Progress tracking with visual indicators
  - Real-time send log
- [x] Implemented 2-minute interval between emails
- [x] Configured Gmail SMTP with App Password support
- [x] Added environment configuration files (.env.local, .env.example)

## Current Structure

| File/Directory | Purpose | Status |
|----------------|---------|--------|
| `src/lib/email.ts` | Gmail SMTP configuration | ✅ Ready |
| `src/app/api/send-email/route.ts` | Email sending API | ✅ Ready |
| `src/components/AutoMailer.tsx` | Main UI component | ✅ Ready |
| `src/app/page.tsx` | Home page | ✅ Ready |
| `.env.local` | Gmail credentials | ⚠️ Needs your App Password |
| `.env.example` | Environment template | ✅ Ready |

## How to Use

### 1. Configure Gmail

For Gmail, you need an **App Password** (not your regular password):
1. Go to https://myaccount.google.com/security
2. Enable 2-Step Verification
3. Go to App Passwords
4. Create a new app password for "Mail"
5. Copy the 16-character password
6. Edit `.env.local` and replace `your_app_password_here` with your App Password

### 2. Run the App

```bash
bun dev
```

### 3. Using the Auto Mailer

1. **Recipient List**: Enter email addresses (one per line) in the text area
2. **Parse**: Click "Parse Recipients" to validate emails
3. **Compose**: Fill in subject and body (use HTML formatting if desired)
4. **Attachments**: Add PDF files if needed
5. **Send**: Click "Start Sending" - emails will be sent one every 2 minutes

### Controls

- **Start Sending**: Begins the campaign
- **Pause**: Temporarily stops (can resume)
- **Stop**: Cancels the campaign
- **New Campaign**: Resets everything for a new batch

## Important Notes

- Emails are sent sequentially with a 2-minute delay between each
- The app must stay open/running during the sending process
- All attachments are sent with every email
- Progress and logs are visible in real-time

## Pending Improvements

- [ ] None currently - core functionality complete
