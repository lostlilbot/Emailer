import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, verifyConnection } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    // First verify the Gmail connection
    const isConnected = await verifyConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: 'Gmail connection failed. Please verify your credentials and try again.' },
        { status: 401 }
      );
    }
    
    const body = await request.json();
    const { to, subject, html, text, attachments } = body;

    if (!to || !subject) {
      return NextResponse.json(
        { error: 'Missing required fields: to and subject are required' },
        { status: 400 }
      );
    }

    const result = await sendEmail({
      to,
      subject,
      html: html || '',
      text: text || html?.replace(/<[^>]*>/g, '') || '',
      attachments,
    });

    if (result.success) {
      return NextResponse.json({ 
        success: true, 
        messageId: result.messageId 
      });
    } else {
      return NextResponse.json(
        { error: result.error || 'Failed to send email' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const isConnected = await verifyConnection();
    return NextResponse.json({ connected: isConnected });
  } catch (error) {
    return NextResponse.json(
      { connected: false, error: 'Failed to verify connection' },
      { status: 500 }
    );
  }
}
