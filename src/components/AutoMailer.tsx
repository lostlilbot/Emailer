'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface Recipient {
  email: string;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  error?: string;
}

interface Attachment {
  filename: string;
  content: string;
  contentType: string;
}

type SendStatus = 'idle' | 'sending' | 'paused' | 'completed';

export default function AutoMailer() {
  // Recipient list
  const [recipientText, setRecipientText] = useState('');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  
  // Email content
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [useHtml, setUseHtml] = useState(true);
  
  // Attachments
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Sending state
  const [status, setStatus] = useState<SendStatus>('idle');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sendLog, setSendLog] = useState<string[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  
  // Timer reference
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const INTERVAL_MS = 2 * 60 * 1000; // 2 minutes
  
  // Refs for current values (to avoid dependency issues)
  const statusRef = useRef(status);
  const currentIndexRef = useRef(currentIndex);
  const recipientsRef = useRef(recipients);
  const subjectRef = useRef(subject);
  const bodyRef = useRef(body);
  const useHtmlRef = useRef(useHtml);
  const attachmentsRef = useRef(attachments);
  
  // Keep refs in sync
  useEffect(() => { statusRef.current = status; }, [status]);
  useEffect(() => { currentIndexRef.current = currentIndex; }, [currentIndex]);
  useEffect(() => { recipientsRef.current = recipients; }, [recipients]);
  useEffect(() => { subjectRef.current = subject; }, [subject]);
  useEffect(() => { bodyRef.current = body; }, [body]);
  useEffect(() => { useHtmlRef.current = useHtml; }, [useHtml]);
  useEffect(() => { attachmentsRef.current = attachments; }, [attachments]);
  
  // Add log entry
  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setSendLog(prev => [`[${timestamp}] ${message}`, ...prev.slice(0, 49)]);
  }, []);
  
  // Parse recipients from text
  const parseRecipients = useCallback(() => {
    const lines = recipientText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
    
    const parsed = lines.map(email => ({
      email,
      status: 'pending' as const,
    }));
    
    setRecipients(parsed);
    setCurrentIndex(0);
    setStatus('idle');
  }, [recipientText]);
  
  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    
    const newAttachments: Attachment[] = [];
    let processedCount = 0;
    
    Array.from(files).forEach(file => {
      if (file.type === 'application/pdf') {
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          newAttachments.push({
            filename: file.name,
            content: base64,
            contentType: 'application/pdf',
          });
          processedCount++;
          if (processedCount === files.length) {
            setAttachments(prev => [...prev, ...newAttachments]);
          }
        };
        reader.readAsDataURL(file);
      } else {
        processedCount++;
        if (processedCount === files.length) {
          setAttachments(prev => [...prev, ...newAttachments]);
        }
      }
    });
    
    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };
  
  // Remove attachment
  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };
  
  // Verify Gmail connection
  const verifyGmail = async () => {
    setIsVerifying(true);
    setIsConnected(null);
    try {
      const response = await fetch('/api/send-email', { method: 'GET' });
      const data = await response.json();
      setIsConnected(data.connected);
      if (data.connected) {
        addLog('✓ Gmail connected successfully!');
      } else {
        addLog('✗ Gmail connection failed. Please check your credentials.');
      }
    } catch (error) {
      setIsConnected(false);
      addLog('✗ Failed to verify Gmail connection');
    } finally {
      setIsVerifying(false);
    }
  };
  
  // Send single email
  const sendSingleEmail = async (recipient: Recipient): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: recipient.email,
          subject: subjectRef.current,
          html: useHtmlRef.current ? bodyRef.current : undefined,
          text: useHtmlRef.current ? undefined : bodyRef.current,
          attachments: attachmentsRef.current.length > 0 ? attachmentsRef.current : undefined,
        }),
      });
      
      const data = await response.json();
      
      if (data.success) {
        return { success: true };
      } else {
        return { success: false, error: data.error };
      }
    } catch (error) {
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  };
  
  // Process next recipient
  const processNextRecipient = useCallback(async () => {
    const currentStatus = statusRef.current;
    const idx = currentIndexRef.current;
    const currentRecipients = recipientsRef.current;
    
    if (currentStatus !== 'sending') return;
    if (idx >= currentRecipients.length) {
      setStatus('completed');
      addLog('All emails processed!');
      return;
    }
    
    const recipient = currentRecipients[idx];
    addLog(`Sending to ${recipient.email}...`);
    
    // Update status to sending
    setRecipients(prev => prev.map((r, i) => 
      i === idx ? { ...r, status: 'sending' } : r
    ));
    
    const result = await sendSingleEmail(recipient);
    
    if (result.success) {
      setRecipients(prev => prev.map((r, i) => 
        i === idx ? { ...r, status: 'sent' } : r
      ));
      addLog(`✓ Email sent to ${recipient.email}`);
    } else {
      setRecipients(prev => prev.map((r, i) => 
        i === idx ? { ...r, status: 'failed', error: result.error } : r
      ));
      addLog(`✗ Failed to send to ${recipient.email}: ${result.error}`);
    }
    
    // Move to next
    const nextIndex = idx + 1;
    setCurrentIndex(nextIndex);
    
    if (nextIndex < currentRecipients.length && statusRef.current === 'sending') {
      // Schedule next email
      timerRef.current = setTimeout(() => {
        processNextRecipient();
      }, INTERVAL_MS);
      
      const nextRecipient = currentRecipients[nextIndex];
      addLog(`Next email to ${nextRecipient.email} scheduled in 2 minutes...`);
    } else if (nextIndex >= currentRecipients.length) {
      setStatus('completed');
      addLog('All emails processed!');
    }
  }, [addLog]);
  
  // Start sending
  const startSending = () => {
    if (recipients.length === 0) {
      addLog('Please add recipients first');
      return;
    }
    if (!subject.trim()) {
      addLog('Please enter a subject');
      return;
    }
    
    // Verify Gmail connection before starting
    if (!isConnected) {
      addLog('Please verify Gmail login first by clicking "Verify Gmail Login"');
      return;
    }
    
    setStatus('sending');
    addLog(`Starting to send ${recipients.length} emails (one every 2 minutes)...`);
    
    // Send first email immediately
    processNextRecipient();
  };
  
  // Pause sending
  const pauseSending = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setStatus('paused');
    addLog('Sending paused');
  };
  
  // Resume sending
  const resumeSending = () => {
    setStatus('sending');
    addLog('Resuming...');
    processNextRecipient();
  };
  
  // Stop sending
  const stopSending = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setStatus('idle');
    addLog('Sending stopped');
  };
  
  // Reset everything
  const resetAll = () => {
    stopSending();
    setRecipients([]);
    setRecipientText('');
    setSubject('');
    setBody('');
    setAttachments([]);
    setCurrentIndex(0);
    setSendLog([]);
  };
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);
  
  // Calculate progress
  const sentCount = recipients.filter(r => r.status === 'sent').length;
  const failedCount = recipients.filter(r => r.status === 'failed').length;
  const progress = recipients.length > 0 ? ((sentCount + failedCount) / recipients.length) * 100 : 0;
  
  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold text-gray-800">📧 Auto Mailer</h1>
      <p className="text-gray-600">Personal email sender - one email every 2 minutes</p>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column - Input */}
        <div className="space-y-6">
          {/* Recipient List */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">1. Recipient List</h2>
            <p className="text-sm text-gray-500 mb-2">Enter email addresses (one per line):</p>
            <textarea
              value={recipientText}
              onChange={(e) => setRecipientText(e.target.value)}
              placeholder="email1@example.com&#10;email2@example.com&#10;email3@example.com"
              className="w-full h-40 p-3 border border-gray-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="flex gap-2 mt-3">
              <button
                onClick={parseRecipients}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Parse Recipients
              </button>
              {recipients.length > 0 && (
                <button
                  onClick={() => { setRecipients([]); setCurrentIndex(0); }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
            {recipients.length > 0 && (
              <p className="mt-2 text-sm text-green-600">
                ✓ {recipients.length} recipients parsed
              </p>
            )}
          </div>
          
          {/* Email Composition */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">2. Email Content</h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter email subject..."
                  className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-700">
                    Body
                  </label>
                  <label className="flex items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={useHtml}
                      onChange={(e) => setUseHtml(e.target.checked)}
                      className="rounded"
                    />
                    Use HTML formatting
                  </label>
                </div>
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder={useHtml ? '<p>Hello,</p><p>Your message here...</p>' : 'Enter email body...'}
                  className="w-full h-48 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm"
                />
              </div>
            </div>
          </div>
          
          {/* Attachments */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">3. Attachments (PDF)</h2>
            
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              📎 Add PDF Files
            </button>
            
            {attachments.length > 0 && (
              <div className="mt-4 space-y-2">
                {attachments.map((att, i) => (
                  <div key={i} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <span className="text-sm text-gray-700">📄 {att.filename}</span>
                    <button
                      onClick={() => removeAttachment(i)}
                      className="text-red-500 hover:text-red-700"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        
        {/* Right Column - Control & Status */}
        <div className="space-y-6">
          {/* Gmail Connection */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Gmail Connection</h2>
            <p className="text-sm text-gray-500 mb-4">Verify your Gmail login before sending emails:</p>
            
            <div className="flex items-center gap-4">
              <button
                onClick={verifyGmail}
                disabled={isVerifying}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
              >
                {isVerifying ? '🔄 Verifying...' : '🔐 Verify Gmail Login'}
              </button>
              
              {isConnected === true && (
                <span className="text-green-600 font-medium">✓ Connected</span>
              )}
              {isConnected === false && (
                <span className="text-red-600 font-medium">✗ Not Connected</span>
              )}
            </div>
          </div>
          
          {/* Controls */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">4. Send Control</h2>
            
            <div className="flex flex-wrap gap-2">
              {status === 'idle' && (
                <button
                  onClick={startSending}
                  disabled={recipients.length === 0 || !subject.trim()}
                  className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  🚀 Start Sending
                </button>
              )}
              
              {status === 'sending' && (
                <>
                  <button
                    onClick={pauseSending}
                    className="px-6 py-3 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 transition-colors"
                  >
                    ⏸️ Pause
                  </button>
                  <button
                    onClick={stopSending}
                    className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    ⏹️ Stop
                  </button>
                </>
              )}
              
              {status === 'paused' && (
                <>
                  <button
                    onClick={resumeSending}
                    className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    ▶️ Resume
                  </button>
                  <button
                    onClick={stopSending}
                    className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    ⏹️ Stop
                  </button>
                </>
              )}
              
              {status === 'completed' && (
                <button
                  onClick={resetAll}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  🔄 New Campaign
                </button>
              )}
            </div>
            
            {status === 'sending' && (
              <p className="mt-3 text-sm text-orange-600">
                ⏱️ Next email in 2 minutes...
              </p>
            )}
          </div>
          
          {/* Progress */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Progress</h2>
            
            <div className="mb-4">
              <div className="flex justify-between text-sm mb-1">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
            
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-gray-50 rounded">
                <p className="text-2xl font-bold text-gray-800">{recipients.length}</p>
                <p className="text-sm text-gray-500">Total</p>
              </div>
              <div className="p-3 bg-green-50 rounded">
                <p className="text-2xl font-bold text-green-600">{sentCount}</p>
                <p className="text-sm text-green-500">Sent</p>
              </div>
              <div className="p-3 bg-red-50 rounded">
                <p className="text-2xl font-bold text-red-600">{failedCount}</p>
                <p className="text-sm text-red-500">Failed</p>
              </div>
            </div>
          </div>
          
          {/* Recipient Status */}
          {recipients.length > 0 && (
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">Recipient Status</h2>
              <div className="max-h-48 overflow-y-auto space-y-1">
                {recipients.map((r, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between p-2 rounded text-sm ${
                      r.status === 'sent' ? 'bg-green-50' :
                      r.status === 'failed' ? 'bg-red-50' :
                      r.status === 'sending' ? 'bg-yellow-50' :
                      'bg-gray-50'
                    }`}
                  >
                    <span>{r.email}</span>
                    <span className={
                      r.status === 'sent' ? 'text-green-600' :
                      r.status === 'failed' ? 'text-red-600' :
                      r.status === 'sending' ? 'text-yellow-600' :
                      'text-gray-400'
                    }>
                      {r.status === 'sent' ? '✓' :
                       r.status === 'failed' ? '✗' :
                       r.status === 'sending' ? '⏳' :
                       '○'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Send Log */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Send Log</h2>
            <div className="bg-gray-900 text-green-400 p-4 rounded-lg h-64 overflow-y-auto font-mono text-xs">
              {sendLog.length === 0 ? (
                <p className="text-gray-500">No activity yet...</p>
              ) : (
                sendLog.map((log, i) => (
                  <p key={i} className="mb-1">{log}</p>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
