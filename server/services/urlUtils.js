// Utility helpers for cleaning job URLs before sending them to users

// Shorten LinkedIn job URLs like:
//   https://ae.linkedin.com/jobs/view/guest-service-executive-...-4346098594?refId=...
// into:
//   https://www.linkedin.com/jobs/view/4346098594
export function shortenJobUrl(original) {
  if (!original) return original;

  try {
    const url = new URL(original);
    const host = url.hostname.toLowerCase();

    // Only touch LinkedIn job URLs
    if (!host.includes('linkedin.com') || !url.pathname.includes('/jobs/view/')) {
      return original;
    }

    const segments = url.pathname.split('/').filter(Boolean);

    // Look for the last numeric id in the path (e.g. ...-4346098594 or /jobs/view/4346098594)
    let jobId = null;
    for (let i = segments.length - 1; i >= 0; i -= 1) {
      const match = segments[i].match(/(\d{5,})/); // 5+ digits to avoid tiny numbers
      if (match) {
        jobId = match[1];
        break;
      }
    }

    if (!jobId) {
      return original;
    }

    return `https://www.linkedin.com/jobs/view/${jobId}`;
  } catch {
    return original;
  }
}
