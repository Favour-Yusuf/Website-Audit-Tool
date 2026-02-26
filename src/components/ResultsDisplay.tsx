interface Props {
  results: any;
}

export default function ResultsDisplay({ results }: Props) {
  const { score, issues, opportunityLoss, details } = results;

  return (
    <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
      <div className="text-center mb-6">
        <div className="text-5xl font-bold text-blue-600">{score}/100</div>
        <p className="text-gray-600 mt-2">Conversion Audit Score</p>
      </div>

      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-3">Key Issues</h2>
        {issues.length > 0 ? (
          <ul className="list-disc list-inside space-y-1 text-gray-700">
            {issues.map((issue: any, idx: any) => (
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
        </div>
      </details>
    </div>
  );
}