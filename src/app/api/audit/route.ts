import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import * as cheerio from 'cheerio';
import axios from 'axios';

// Helper: fetch HTML with timeout
async function fetchHTML(url: string) {
  try {
    const { data } = await axios.get(url, { timeout: 10000 });
    return data;
  } catch {
    return null;
  }
}

// Helper: get PageSpeed data
async function getPageSpeedData(url: string) {
  const apiKey = process.env.NEXT_PUBLIC_PAGESPEED_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await axios.get(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed`,
      {
        params: {
          url,
          key: apiKey,
          strategy: 'mobile',
        },
        timeout: 10000,
      }
    );
    return response.data;
  } catch {
    return null;
  }
}

// Helper: check broken links (sample up to 10)
async function checkBrokenLinks(baseUrl: string, $: cheerio.CheerioAPI) {
  const links = $('a[href]')
    .map((_, el) => $(el).attr('href'))
    .get()
    .filter((href) => href.startsWith('http') || href.startsWith('/'))
    .slice(0, 10); // limit to 10

  const broken: string[] = [];
  for (const link of links) {
    const absoluteLink = link.startsWith('http') ? link : new URL(link, baseUrl).href;
    try {
      await axios.head(absoluteLink, { timeout: 5000 });
    } catch {
      broken.push(link);
    }
  }
  return broken;
}

export async function POST(request: NextRequest) {
  const { url } = await request.json();

  if (!url) {
    return NextResponse.json({ error: 'URL is required' }, { status: 400 });
  }

  // Normalize URL
  const fullUrl = url.startsWith('http') ? url : `https://${url}`;

  // Fetch HTML
  const html = await fetchHTML(fullUrl);
  if (!html) {
    return NextResponse.json({ error: 'Failed to fetch the URL' }, { status: 500 });
  }

  const $ = cheerio.load(html);

  // Run all checks in parallel
  const [pageSpeedData, brokenLinks] = await Promise.all([
    getPageSpeedData(fullUrl),
    checkBrokenLinks(fullUrl, $),
  ]);

  // --- Technical Basics ---
  const loadTime = pageSpeedData?.lighthouseResult?.audits?.['speed-index']?.displayValue || 'N/A';
  const mobileScore = pageSpeedData?.lighthouseResult?.categories?.performance?.score
    ? Math.round(pageSpeedData.lighthouseResult.categories.performance.score * 100)
    : null;

  const sslPresent = fullUrl.startsWith('https');

  const metaTitle = $('title').text() || null;
  const metaDescription = $('meta[name="description"]').attr('content') || null;

  // --- SEO Basics ---
  const h1Count = $('h1').length;
  const multipleH1 = h1Count > 1;
  const imagesWithoutAlt = $('img:not([alt])').length;
  const wordCount = $('body').text().trim().split(/\s+/).length;
  const schemaPresent = $('script[type="application/ld+json"]').length > 0;

  // --- Conversion Signals ---
  const bodyText = $('body').text().toLowerCase();

  // CTA above fold (simplified: look for buttons/links with certain text within first 1000 chars)
  const earlyHtml = html.slice(0, 2000).toLowerCase();
  const ctaKeywords = ['book', 'schedule', 'consultation', 'free estimate', 'contact'];
  const ctaFound = ctaKeywords.some((kw) => earlyHtml.includes(kw));

  // Keyword presence
  const keywordChecks = {
    book: bodyText.includes('book'),
    schedule: bodyText.includes('schedule'),
    consultation: bodyText.includes('consultation'),
    freeEstimate: bodyText.includes('free estimate'),
    phoneClickable: $('a[href^="tel:"]').length > 0,
    contactForm: $('form').length > 0 || $('input[type="text"]').length > 0,
    licensed: bodyText.includes('licensed'),
    insured: bodyText.includes('insured'),
    financing: bodyText.includes('financing'),
    testimonials: bodyText.includes('testimonial') || bodyText.includes('reviews'),
  };

  // Build issues list
  const issues: string[] = [];

  // Score weights (out of 100)
  let score = 100;
  const deduct = (points: number, issue: string) => {
    score -= points;
    issues.push(issue);
  };

  if (!sslPresent) deduct(5, 'SSL certificate not detected (site not served over HTTPS)');
  if (brokenLinks.length > 0) deduct(5, `${brokenLinks.length} broken link(s) found`);
  if (!metaTitle) deduct(3, 'Missing meta title');
  if (!metaDescription) deduct(3, 'Missing meta description');
  if (h1Count === 0) deduct(5, 'No H1 tag found');
  if (multipleH1) deduct(3, 'Multiple H1 tags (should be only one)');
  if (imagesWithoutAlt > 0) deduct(3, `${imagesWithoutAlt} image(s) missing alt text`);
  if (wordCount < 300) deduct(3, 'Low word count (under 300 words)');
  if (!schemaPresent) deduct(5, 'No schema markup detected');
  if (!ctaFound) deduct(10, 'No clear CTA (book/schedule/consultation) above the fold');
  if (!keywordChecks.phoneClickable) deduct(3, 'Phone number not clickable (tel: link missing)');
  if (!keywordChecks.contactForm) deduct(5, 'No contact form detected');
  if (!keywordChecks.licensed) deduct(2, 'Mention "Licensed" to build trust');
  if (!keywordChecks.insured) deduct(2, 'Mention "Insured" to build trust');
  if (!keywordChecks.financing) deduct(2, 'Consider adding "Financing" options');
  if (!keywordChecks.testimonials) deduct(3, 'No testimonials or reviews found');

  // PageSpeed based deductions
  if (mobileScore !== null) {
    if (mobileScore < 50) deduct(10, `Poor mobile performance (score ${mobileScore})`);
    else if (mobileScore < 70) deduct(5, `Average mobile performance (score ${mobileScore})`);
  } else {
    deduct(3, 'Could not retrieve PageSpeed data (API key missing?)');
  }

  // Ensure score not below 0
  score = Math.max(0, score);

  // Estimate opportunity loss (simple heuristic)
  let opportunityLoss = '';
  if (score >= 80) opportunityLoss = '0–10%';
  else if (score >= 60) opportunityLoss = '10–20%';
  else if (score >= 40) opportunityLoss = '20–30%';
  else opportunityLoss = '30–50%';

  const result = {
    url: fullUrl,
    score,
    issues,
    opportunityLoss,
    details: {
      loadTime,
      mobileScore,
      sslPresent,
      brokenLinks,
      metaTitle,
      metaDescription,
      h1Count,
      multipleH1,
      imagesWithoutAlt,
      wordCount,
      schemaPresent,
      ctaFound,
      keywordChecks,
    },
  };

  return NextResponse.json(result);
}