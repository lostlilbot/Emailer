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
- [x] Added Gmail login verification before every use:
  - Added "Verify Gmail Login" button in the UI
  - API route now verifies connection before sending
  - Prevents sending if Gmail is not verified

## Current Structure

| File/Directory | Purpose | Status |
|----------------|---------|--------|
| `src/lib/email.ts` | Gmail SMTP configuration | ✅ Ready |
| `src/app/api/send-email/route.ts` | Email sending API with verification | ✅ Ready |
| `src/components/AutoMailer.tsx` | Main UI component with verify button | ✅ Ready |
| `src/app/page.tsx` | Home page | ✅ Ready |
| `.env.local` | Gmail credentials (lost.lil.bot@gmail.com) | ✅ Configured |
| `.env.example` | Environment template | ✅ Ready |

## How to Use

### 1. Verify Gmail Login

Before sending emails, click the **"Verify Gmail Login"** button in the Gmail Connection section. This will verify that your credentials are correct.

### 2. Configure Gmail

For Gmail, you can use your **regular password** (if 2-Step Verification is NOT enabled) or an **App Password** (if 2-Step Verification IS enabled):
- Regular password: Use your Gmail login password
- App Password: Go to https://myaccount.google.com/apppasswords to generate one

### 3. Run the App

```bash
bun dev
```

### 4. Using the Auto Mailer

1. **Verify Gmail**: Click "Verify Gmail Login" to confirm your account is connected
2. **Recipient List**: Enter email addresses (one per line) in the text area
3. **Parse**: Click "Parse Recipients" to validate emails
4. **Compose**: Fill in subject and body (use HTML formatting if desired)
5. **Attachments**: Add PDF files if needed
6. **Send**: Click "Start Sending" - emails will be sent one every 2 minutes

### Controls

- **Verify Gmail Login**: Tests your Gmail connection before sending
- **Start Sending**: Begins the campaign (requires Gmail verification)
- **Pause**: Temporarily stops (can resume)
- **Stop**: Cancels the campaign
- **New Campaign**: Resets everything for a new batch

## Important Notes

- **Verify Gmail before every use** - Click the verify button before starting to send
- Emails are sent sequentially with a 2-minute delay between each
- The app must stay open/running during the sending process
- All attachments are sent with every email
- Progress and logs are visible in real-time

## Pending Improvements

- [ ] None currently - core functionality complete
