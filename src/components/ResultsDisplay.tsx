'use client';

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface Props {
  results: any;
}

export default function ResultsDisplay({ results }: Props) {
  const { url, score, issues, opportunityLoss, details } = results;

  const downloadPDF = () => {
    const doc = new jsPDF();
    const pageHeight = doc.internal.pageSize.getHeight();
    const leftMargin = 14;
    const rightMargin = 14;
    const contentWidth = doc.internal.pageSize.getWidth() - leftMargin - rightMargin;
    let y = 22;

    const ensureSpace = (neededHeight = 10) => {
      if (y + neededHeight > pageHeight - 14) {
        doc.addPage();
        y = 20;
      }
    };

    // Title
    doc.setFontSize(20);
    doc.text('Website Conversion Audit Report', leftMargin, y);
    y += 10;

    // URL and Date
    doc.setFontSize(12);
    const wrappedUrl = doc.splitTextToSize(`URL: ${url}`, contentWidth);
    doc.text(wrappedUrl, leftMargin, y);
    y += wrappedUrl.length * 6;
    const date = new Date().toLocaleDateString();
    doc.text(`Date: ${date}`, leftMargin, y);
    y += 10;

    // Score
    doc.setFontSize(16);
    doc.text(`Score: ${score}/100`, leftMargin, y);
    y += 10;

    // Key Issues
    doc.setFontSize(14);
    doc.text('Key Issues:', leftMargin, y);
    y += 8;
    if (issues.length > 0) {
      doc.setFontSize(11);
      issues.forEach((issue: string, index: number) => {
        const issuePrefix = `${index + 1}. `;
        const wrappedIssue = doc.splitTextToSize(`${issuePrefix}${issue}`, contentWidth - 4);
        const issueHeight = wrappedIssue.length * 6;
        ensureSpace(issueHeight + 2);
        doc.text(wrappedIssue, leftMargin + 4, y);
        y += issueHeight + 2;
      });
    } else {
      ensureSpace(8);
      doc.text('No major issues found!', leftMargin + 4, y);
      y += 8;
    }

    // Opportunity Loss
    ensureSpace(12);
    y += 2;
    doc.setFontSize(14);
    const wrappedOpportunity = doc.splitTextToSize(
      `Estimated opportunity loss: ${opportunityLoss} of potential inquiries.`,
      contentWidth
    );
    doc.text(wrappedOpportunity, leftMargin, y);
    y += wrappedOpportunity.length * 7 + 4;

    // Technical Details Table
    autoTable(doc, {
      startY: y,
      head: [['Metric', 'Value']],
      body: [
        ['Load time', details.loadTime],
        ['Mobile score', details.mobileScore ?? 'N/A'],
        ['SSL', details.sslPresent ? 'Good' : 'Bad'],
        ['Broken links', details.brokenLinks.length],
        ['Meta title', details.metaTitle ? 'Good' : 'Bad'],
        ['Meta description', details.metaDescription ? 'Good' : 'Bad'],
        ['H1 count', details.h1Count],
        ['Images missing alt', details.imagesWithoutAlt],
        ['Word count', details.wordCount],
        ['Schema', details.schemaPresent ? 'Good' : 'Bad'],
        ['CTA above fold', details.ctaFound ? 'Good' : 'Bad'],
        ['Phone clickable', details.keywordChecks.phoneClickable ? 'Good' : 'Bad'],
        ['Contact form', details.keywordChecks.contactForm ? 'Good' : 'Bad'],
        ['Licensed', details.keywordChecks.licensed ? 'Good' : 'Bad'],
        ['Insured', details.keywordChecks.insured ? 'Good' : 'Bad'],
        ['Financing', details.keywordChecks.financing ? 'Good' : 'Bad'],
        ['Testimonials', details.keywordChecks.testimonials ? 'Good' : 'Bad'],
      ],
    });

    // Save PDF
    doc.save(`audit-report-${Date.now()}.pdf`);
  };

  return (
    <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
      <div className="flex justify-between items-start mb-4">
        <div className="text-center">
          <div className="text-5xl font-bold text-blue-600">{score}/100</div>
          <p className="text-gray-600 mt-2">Conversion Audit Score</p>
        </div>
        <button
          onClick={downloadPDF}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition"
        >
          Download PDF Report
        </button>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-3">Key Issues</h2>
        {issues.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {issues.map((issue: string, idx: number) => (
              <li key={idx}>{issue}</li>
            ))}
          </ul>
        ) : (
          <p className="text-green-600">No major issues found!</p>
        )}
      </div>

      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-6">
        <p className="text-lg">
          <span className="font-bold">Estimated opportunity loss:</span>{' '}
          {opportunityLoss} of potential inquiries.
        </p>
      </div>

      <details className="text-sm text-gray-500">
        <summary className="cursor-pointer font-medium">View technical details</summary>
        <div className="mt-3 space-y-2">
          <p>Load time: {details.loadTime}</p>
          <p>Mobile score: {details.mobileScore ?? 'N/A'}</p>
          <p>SSL: {details.sslPresent ? '✅' : '❌'}</p>
          <p>Broken links: {details.brokenLinks.length}</p>
          <p>Meta title: {details.metaTitle || '❌'}</p>
          <p>Meta description: {details.metaDescription || '❌'}</p>
          <p>H1 count: {details.h1Count}</p>
          <p>Images missing alt: {details.imagesWithoutAlt}</p>
          <p>Word count: {details.wordCount}</p>
          <p>Schema: {details.schemaPresent ? '✅' : '❌'}</p>
          <p>CTA above fold: {details.ctaFound ? '✅' : '❌'}</p>
          <p>Phone clickable: {details.keywordChecks.phoneClickable ? '✅' : '❌'}</p>
          <p>Contact form: {details.keywordChecks.contactForm ? '✅' : '❌'}</p>
          <p>Licensed: {details.keywordChecks.licensed ? '✅' : '❌'}</p>
          <p>Insured: {details.keywordChecks.insured ? '✅' : '❌'}</p>
          <p>Financing: {details.keywordChecks.financing ? '✅' : '❌'}</p>
          <p>Testimonials: {details.keywordChecks.testimonials ? '✅' : '❌'}</p>
        </div>
      </details>
    </div>
  );
}
