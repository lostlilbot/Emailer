import nodemailer from 'nodemailer';

export interface EmailAttachment {
  filename: string;
  content: string; // base64 encoded
  contentType: string;
}

export interface EmailData {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: EmailAttachment[];
}

// Create Gmail transporter
// Note: For Gmail, you can use your regular password (if no 2FA) or App Password (if 2FA is enabled)
// Generate app password at: https://myaccount.google.com/apppasswords
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.GMAIL_USER || 'lost.lil.bot@gmail.com',
      pass: process.env.GMAIL_APP_PASSWORD || '', // Use App Password or regular Gmail password
    },
  });
};

export async function sendEmail(emailData: EmailData): Promise<{ success: boolean; messageId?: string; error?: string }> {
  try {
    const transporter = createTransporter();
    
    const mailOptions = {
      from: process.env.GMAIL_USER || 'lost.lil.bot@gmail.com',
      to: emailData.to,
      subject: emailData.subject,
      text: emailData.text,
      html: emailData.html,
      attachments: emailData.attachments?.map(att => ({
        filename: att.filename,
        content: att.content, // base64
        encoding: 'base64',
        contentType: att.contentType,
      })),
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${emailData.to}: ${info.messageId}`);
    
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Failed to send email to ${emailData.to}:`, error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error occurred' 
    };
  }
}

// Verify Gmail connection
export async function verifyConnection(): Promise<boolean> {
  try {
    const transporter = createTransporter();
    await transporter.verify();
    console.log('Gmail connection verified successfully');
    return true;
  } catch (error) {
    console.error('Gmail connection verification failed:', error);
    return false;
  }
}
