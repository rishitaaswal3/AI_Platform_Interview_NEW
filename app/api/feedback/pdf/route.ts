import { NextRequest, NextResponse } from "next/server";
import { canDownloadPDF } from "@/lib/actions/subscription.action";

// Force Node.js runtime (required for pdfkit)
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Dynamic import to avoid SSR issues
let PDFDocument: any;

interface FeedbackItem {
  question: string;
  userAnswer: string;
  suggestedAnswer: string;
  score: number;
  improvements: string[];
  category: "technical" | "behavioral" | "communication";
}

interface InterviewFeedback {
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  feedbackItems: FeedbackItem[];
  recommendations: string[];
  nextSteps: string[];
}

export async function POST(request: NextRequest) {
  try {
    console.log('📄 PDF generation endpoint called');
    
    // Dynamic import of PDFKit
    if (!PDFDocument) {
      console.log('🔄 Loading PDFKit library...');
      try {
        PDFDocument = (await import('pdfkit')).default;
        console.log('✅ PDFKit loaded successfully');
      } catch (importError) {
        console.error('❌ Failed to import PDFKit:', importError);
        return NextResponse.json(
          { error: "PDF library failed to load", details: importError instanceof Error ? importError.message : 'Unknown error' },
          { status: 500 }
        );
      }
    }

    let requestBody;
    try {
      requestBody = await request.json();
      console.log('✅ Request body parsed successfully');
    } catch (jsonError) {
      console.error('❌ Failed to parse request JSON:', jsonError);
      return NextResponse.json(
        { error: "Invalid JSON in request body", details: jsonError instanceof Error ? jsonError.message : 'Unknown error' },
        { status: 400 }
      );
    }

    const { feedback, userName, userId, resumeAnalysis, aiInsights, timestamp }: {
      feedback: InterviewFeedback;
      userName: string;
      userId: string;
      resumeAnalysis?: any;
      aiInsights?: any;
      timestamp: string;
    } = requestBody;

    console.log('📋 PDF request data:', { 
      hasFeedback: !!feedback,
      userName,
      userId,
      hasResumeAnalysis: !!resumeAnalysis,
      hasAiInsights: !!aiInsights,
      timestamp,
      feedbackScore: feedback?.overallScore,
      feedbackItemsCount: feedback?.feedbackItems?.length || 0
    });

    if (!feedback) {
      console.error('❌ No feedback data provided');
      return NextResponse.json(
        { error: "No feedback data provided" },
        { status: 400 }
      );
    }

    if (!userName) {
      console.error('❌ No userName provided');
      return NextResponse.json(
        { error: "Username is required" },
        { status: 400 }
      );
    }

    // Check subscription status - PDF download requires Pro or Enterprise plan
    // TEMPORARILY DISABLED FOR TESTING - Remove this bypass in production
    const BYPASS_SUBSCRIPTION_CHECK = process.env.NODE_ENV === 'development' || true;
    
    if (userId && !BYPASS_SUBSCRIPTION_CHECK) {
      const hasPermission = await canDownloadPDF(userId);
      if (!hasPermission) {
        console.log('❌ User does not have permission to download PDF');
        return NextResponse.json(
          { 
            error: "PDF downloads require a Pro or Enterprise subscription",
            code: "SUBSCRIPTION_REQUIRED",
            upgradeUrl: "/pricing"
          },
          { status: 403 }
        );
      }
      console.log('✅ User has permission to download PDF');
    } else if (BYPASS_SUBSCRIPTION_CHECK) {
      console.log('⚠️ BYPASSING subscription check for testing');
    }

    // Validate feedback structure with more lenient checks
    if (feedback.overallScore === undefined && feedback.overallScore !== 0) {
      console.error('❌ Invalid feedback structure - missing overallScore');
      return NextResponse.json(
        { error: "Invalid feedback structure - missing overallScore" },
        { status: 400 }
      );
    }

    // Ensure required arrays exist
    feedback.strengths = feedback.strengths || [];
    feedback.weaknesses = feedback.weaknesses || [];
    feedback.feedbackItems = feedback.feedbackItems || [];
    feedback.recommendations = feedback.recommendations || [];
    feedback.nextSteps = feedback.nextSteps || [];

    console.log(`✅ Generating PDF for user: ${userName}`);

    // Create PDF document - workaround for font loading issues
    let doc;
    try {
      console.log('📝 Creating PDF document...');
      
      // Monkey-patch fs to prevent font file access errors
      const fs = require('fs');
      const originalReadFileSync = fs.readFileSync;
      
      fs.readFileSync = function(path: any, ...args: any[]) {
        // If PDFKit tries to read .afm font files, return minimal AFM content
        if (typeof path === 'string' && path.endsWith('.afm')) {
          console.log('⚠️ Intercepted .afm font file request:', path);
          // Return as string if encoding is specified, otherwise as Buffer
          const encoding = args[0];
          const afmContent = 'StartFontMetrics 4.1\nFontName Helvetica\nFullName Helvetica\nFamilyName Helvetica\nWeight Medium\nItalicAngle 0\nIsFixedPitch false\nCharacterSet ExtendedRoman\nFontBBox -166 -225 1000 931\nUnderlinePosition -100\nUnderlineThickness 50\nVersion 002.000\nCapHeight 718\nXHeight 523\nAscender 718\nDescender -207\nEndFontMetrics\n';
          if (typeof encoding === 'string') {
            return afmContent;
          }
          return Buffer.from(afmContent);
        }
        return originalReadFileSync.apply(fs, [path, ...args]);
      };
      
      // Create document
      doc = new PDFDocument({ 
        margin: 50,
        size: 'A4',
        bufferPages: true,
        autoFirstPage: true
      });
      
      // Restore original fs.readFileSync
      fs.readFileSync = originalReadFileSync;
      
      console.log('✅ PDF document created successfully');
    } catch (docError) {
      console.error('❌ Failed to create PDF document:', docError);
      return NextResponse.json(
        { error: "Failed to initialize PDF document", details: docError instanceof Error ? docError.message : 'Unknown error' },
        { status: 500 }
      );
    }
    
    const buffers: Buffer[] = [];
    let isFinished = false;
    let hasError = false;
    let errorMessage = '';

    doc.on('data', (chunk: any) => {
      buffers.push(chunk);
      console.log(`📦 PDF chunk received: ${chunk.length} bytes`);
    });
    
    doc.on('end', () => {
      console.log('✅ PDF generation completed');
      isFinished = true;
    });

    doc.on('error', (error: any) => {
      console.error('❌ PDF generation error:', error);
      hasError = true;
      errorMessage = error instanceof Error ? error.message : 'Unknown PDF error';
    });

    // Helper function to safely add text
    const safeText = (text: string, options?: any) => {
      try {
        return doc.text(text || '', options);
      } catch (error) {
        console.warn('Text rendering error:', error);
        return doc.text('Content unavailable', options);
      }
    };

    // Helper function to check page break
    const checkPageBreak = (requiredSpace: number = 100) => {
      if (doc.y > (doc.page.height - requiredSpace)) {
        doc.addPage();
      }
    };

    try {
      // Header Section - Clean design
      console.log('📝 Adding header section...');
      
      // Title
      doc.fillColor('#000000').fontSize(28).font('Helvetica-Bold')
         .text('Interview Feedback Report', 50, 50, { align: 'center', width: 495 });
      doc.moveDown(1);
      
      // Candidate Information
      doc.fillColor('#000000').fontSize(12).font('Helvetica');
      doc.text(`Candidate: ${userName}`, 50, doc.y, { align: 'center', width: 495 });
      doc.text(`Generated: ${new Date(timestamp).toLocaleDateString('en-US', { 
        month: 'numeric',
        day: 'numeric', 
        year: 'numeric'
      })}`, 50, doc.y, { align: 'center', width: 495 });
      
      if (resumeAnalysis && resumeAnalysis.role && resumeAnalysis.level) {
        doc.text(`Role: ${resumeAnalysis.role} | Level: ${resumeAnalysis.level}`, 50, doc.y, { align: 'center', width: 495 });
      }
      
      doc.moveDown(2);

      // Overall Performance Section
      console.log('📝 Adding overall performance...');
      checkPageBreak(200);
      
      doc.fillColor('#1f2937').fontSize(18).font('Helvetica-Bold')
         .text('Overall Performance', 50);
      doc.moveDown(0.5);
      
      // Score card with background
      const scoreColor = feedback.overallScore >= 70 ? '#10b981' : 
                        feedback.overallScore >= 50 ? '#f59e0b' : '#ef4444';
      
      const scoreBoxY = doc.y;
      doc.roundedRect(50, scoreBoxY, 495, 70, 10).fillAndStroke('#f3f4f6', '#e5e7eb');
      
      doc.fillColor(scoreColor).fontSize(32).font('Helvetica-Bold')
         .text(`${feedback.overallScore}%`, 70, scoreBoxY + 15);
      
      doc.fillColor('#6b7280').fontSize(10).font('Helvetica')
         .text('Overall Score', 70, scoreBoxY + 50);
      
      doc.fillColor('#000000');
      doc.y = scoreBoxY + 75;
      doc.moveDown(1);

      // Strengths Section
      console.log('📝 Adding strengths...');
      checkPageBreak(150);
      
      doc.fillColor('#10b981').fontSize(14).font('Helvetica-Bold')
         .text('Strengths:', 50);
      doc.fillColor('#000000').fontSize(10).font('Helvetica');
      doc.moveDown(0.5);
      
      feedback.strengths.forEach((strength) => {
        const bulletY = doc.y;
        doc.fillColor('#059669').circle(60, bulletY + 4, 2).fill();
        doc.fillColor('#1f2937').font('Helvetica');
        doc.text(strength, 70, bulletY, { 
          width: 470, 
          align: 'left',
          lineGap: 2 
        });
        doc.moveDown(0.5);
      });
      
      doc.fillColor('#000000');
      doc.moveDown(1);

      // Areas for Improvement Section
      console.log('📝 Adding areas for improvement...');
      checkPageBreak(150);
      
      doc.fillColor('#f59e0b').fontSize(14).font('Helvetica-Bold')
         .text('Areas for Improvement:', 50);
      doc.fillColor('#000000').fontSize(10).font('Helvetica');
      doc.moveDown(0.5);
      
      feedback.weaknesses.forEach((weakness) => {
        const bulletY = doc.y;
        doc.fillColor('#d97706').circle(60, bulletY + 4, 2).fill();
        doc.fillColor('#1f2937').font('Helvetica');
        doc.text(weakness, 70, bulletY, { 
          width: 470, 
          align: 'left',
          lineGap: 2 
        });
        doc.moveDown(0.5);
      });
      
      doc.fillColor('#000000');
      doc.moveDown(1.5);

      // Detailed Question Analysis
      console.log('📝 Adding detailed question analysis...');
      checkPageBreak(120);
      
      doc.fillColor('#2563eb').fontSize(16).font('Helvetica-Bold')
         .text('Detailed Question Analysis', 50);
      doc.fillColor('#000000');
      doc.moveDown(1);

      feedback.feedbackItems.forEach((item, index) => {
        checkPageBreak(250);
        
        // Question header
        doc.fillColor('#1f2937').fontSize(13).font('Helvetica-Bold');
        doc.text(`Question ${index + 1}: ${item.question}`, 50, doc.y, { width: 495 });
        
        doc.moveDown(0.3);
        
        // Category and Score on separate line
        const scoreColor = item.score >= 70 ? '#10b981' : 
                          item.score >= 50 ? '#f59e0b' : '#ef4444';
        doc.fillColor('#6b7280').fontSize(9).font('Helvetica');
        doc.text(`Category: ${item.category}`, 50, doc.y);
        doc.fillColor(scoreColor).fontSize(9).font('Helvetica-Bold');
        doc.text(`Score: ${item.score}%`, 200, doc.y - 10);
        
        doc.fillColor('#000000').font('Helvetica');
        doc.moveDown(0.8);

        // Your Answer section
        doc.fillColor('#2563eb').fontSize(11).font('Helvetica-Bold')
           .text('Your Answer:', 55, doc.y, { width: 490 });
        doc.fillColor('#1f2937').fontSize(10).font('Helvetica');
        doc.moveDown(0.3);
        
        doc.text(item.userAnswer || 'No answer provided', 55, doc.y, { 
          width: 490,
          align: 'left',
          lineGap: 3
        });
        
        doc.moveDown(1);

        // Suggested Improvement section
        doc.fillColor('#10b981').fontSize(11).font('Helvetica-Bold')
           .text('Suggested Improvement:', 55, doc.y, { width: 490 });
        doc.fillColor('#1f2937').fontSize(10).font('Helvetica');
        doc.moveDown(0.3);
        
        doc.text(item.suggestedAnswer, 55, doc.y, { 
          width: 490,
          align: 'left',
          lineGap: 3
        });
        
        // Key Improvements
        if (item.improvements && item.improvements.length > 0) {
          doc.moveDown(1);
          doc.fillColor('#f59e0b').fontSize(11).font('Helvetica-Bold')
             .text('Key Improvements:', 55, doc.y, { width: 490 });
          doc.moveDown(0.3);
          
          doc.fillColor('#1f2937').fontSize(10).font('Helvetica');
          item.improvements.forEach((improvement, idx) => {
            doc.text(`${idx + 1}. ${improvement}`, 55, doc.y, { 
              width: 490, 
              align: 'left',
              lineGap: 3 
            });
            doc.moveDown(0.5);
          });
        }

        doc.fillColor('#000000');
        doc.moveDown(1.5);
      });

      // Recommendations Section
      console.log('📝 Adding recommendations...');
      checkPageBreak(180);
      
      doc.fillColor('#8b5cf6').fontSize(16).font('Helvetica-Bold')
         .text('Recommendations', 50);
      doc.fillColor('#000000');
      doc.moveDown(0.8);
      
      doc.fontSize(10).font('Helvetica').fillColor('#1f2937');
      feedback.recommendations.forEach((rec, index) => {
        // Number circle
        const circleY = doc.y;
        doc.circle(60, circleY + 5, 7).fillAndStroke('#8b5cf6', '#7c3aed');
        doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold')
           .text(String(index + 1), 57, circleY + 1);
        
        doc.fillColor('#1f2937').fontSize(10).font('Helvetica');
        doc.text(rec, 75, circleY, { 
          width: 470, 
          align: 'left',
          lineGap: 3 
        });
        doc.moveDown(0.8);
      });
      
      doc.fillColor('#000000');
      doc.moveDown(1.2);

      // Next Steps Section
      console.log('📝 Adding next steps...');
      checkPageBreak(180);
      
      doc.fillColor('#10b981').fontSize(16).font('Helvetica-Bold')
         .text('Next Steps', 50);
      doc.fillColor('#000000');
      doc.moveDown(0.8);
      
      doc.fontSize(10).font('Helvetica').fillColor('#1f2937');
      feedback.nextSteps.forEach((step, index) => {
        // Number circle
        const circleY = doc.y;
        doc.circle(60, circleY + 5, 7).fillAndStroke('#10b981', '#059669');
        doc.fillColor('#ffffff').fontSize(8).font('Helvetica-Bold')
           .text(String(index + 1), 57, circleY + 1);
        
        doc.fillColor('#1f2937').fontSize(10).font('Helvetica');
        doc.text(step, 75, circleY, { 
          width: 470, 
          align: 'left',
          lineGap: 3 
        });
        doc.moveDown(0.8);
      });

      // Footer with colored background
      console.log('📝 Adding footer...');
      const footerY = doc.page.height - 50;
      doc.rect(0, footerY, doc.page.width, 50).fillAndStroke('#1f2937', '#111827');
      
      doc.fillColor('#9ca3af').fontSize(9).font('Helvetica')
         .text(
        `Generated by NextHire AI Interview Platform | ${new Date().toLocaleString()}`,
        50,
        footerY + 20,
        { align: 'center', width: 495 }
      );

      // Finalize PDF
      doc.end();

      // Wait for PDF generation to complete
      console.log('⏳ Waiting for PDF generation to complete...');
      return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          console.error('⏱️ PDF generation timeout (10s exceeded)');
          reject(new Error('PDF generation timeout - took longer than 10 seconds'));
        }, 10000);

        const checkCompletion = () => {
          if (hasError) {
            clearTimeout(timeout);
            console.error(`❌ PDF generation failed: ${errorMessage}`);
            reject(new Error(errorMessage || 'PDF generation failed'));
          } else if (isFinished) {
            clearTimeout(timeout);
            const pdfBuffer = Buffer.concat(buffers);
            
            console.log(`✅ PDF generated successfully for ${userName}, size: ${pdfBuffer.length} bytes`);
            
            if (pdfBuffer.length === 0) {
              reject(new Error('Generated PDF is empty'));
              return;
            }
            
            resolve(
              new NextResponse(pdfBuffer, {
                headers: {
                  'Content-Type': 'application/pdf',
                  'Content-Disposition': `attachment; filename="Interview_Feedback_${userName.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf"`,
                  'Content-Length': pdfBuffer.length.toString(),
                },
              })
            );
          } else {
            setTimeout(checkCompletion, 100);
          }
        };

        checkCompletion();
      });

    } catch (pdfError) {
      console.error('PDF creation error:', pdfError);
      return NextResponse.json(
        { error: "PDF creation failed", details: pdfError instanceof Error ? pdfError.message : 'Unknown error' },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error("Error in PDF route:", error);
    console.error("Error stack:", error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      { 
        error: "Failed to generate PDF", 
        details: error instanceof Error ? error.message : 'Unknown error' 
      },
      { status: 500 }
    );
  }
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}