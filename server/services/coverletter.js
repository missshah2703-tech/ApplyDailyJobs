import dotenv from 'dotenv';
import OpenAI from 'openai';

dotenv.config();

const apiKey = process.env.OPENAI_API_KEY;

let client = null;

function getClient() {
  if (!apiKey) {
    return null;
  }
  if (!client) {
    client = new OpenAI({ apiKey });
  }
  return client;
}

function buildFallbackCoverLetter({ profile, job }) {
  const userName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Candidate';
  const designation = profile.designation || job.title || 'the role';
  const skills = profile.skills || '';
  const experience = profile.years_experience || profile.experience || '';

  const jobTitle = job.title || designation;
  const companyName = job.companyName || 'your company';
  const location = job.location || '';
  const jobDescription = job.description || job.descriptionSnippet || '';

  const skillsText = skills || '';
  const experienceText = experience || '';

  const hasDescription = !!jobDescription;
  const descriptionLine = hasDescription
    ? 'The responsibilities described for this role closely match my background and strengths, and I am comfortable working with the key areas mentioned in the job description.'
    : '';

  const skillsSentence = skillsText
    ? `My core strengths include ${skillsText}, and I am confident these will help me contribute value from day one.`
    : '';

  const experienceSentence = experienceText
    ? `I have ${experienceText} of experience relevant to this position, working on similar responsibilities and environments.`
    : '';

  return [
    `<p>Dear Hiring Manager,</p>`,
    `<p>I hope you are doing well. I am writing to express my interest in the <strong>${jobTitle}</strong> position${companyName ? ` at <strong>${companyName}</strong>` : ''}${location ? ` based in ${location}` : ''}. I am keen to contribute my skills and experience to support your team's goals.</p>`,
    descriptionLine
      ? `<p>${descriptionLine}</p>`
      : '',
    experienceSentence
      ? `<p>${experienceSentence}</p>`
      : '',
    skillsSentence
      ? `<p>${skillsSentence}</p>`
      : '',
    `<p>I would appreciate the opportunity to discuss how my background aligns with your requirements and how I can add value to your organisation. Please find my updated resume attached for your review.</p>`,
    `<p>Thank you for your time and consideration. I look forward to hearing from you.</p>`,
  ]
    .filter(Boolean)
    .join('');
}

export async function generateCoverLetter({ profile, job }) {
  const openai = getClient();

  // If OpenAI is not configured, always return the fallback template.
  if (!openai) {
    return buildFallbackCoverLetter({ profile, job });
  }

  const userName = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Candidate';
  const designation = profile.designation || job.title || 'the role';
  const skills = profile.skills || '';
  const experience = profile.years_experience || profile.experience || '';

  const jobTitle = job.title || designation;
  const companyName = job.companyName || 'the company';
  const location = job.location || '';
  const jobDescription = job.description || job.descriptionSnippet || '';

  const prompt = `You are an expert career coach. Write a short, professional email cover letter.

Requirements:
- Tone: polite, confident, concise (150-220 words).
- Address to Hiring Manager (no specific name).
- Clearly mention the role "${jobTitle}"${companyName ? ` at "${companyName}"` : ''}.
- Highlight 3-5 relevant skills from: ${skills || 'N/A'}.
- Experience summary: ${experience || 'N/A'}.
- If job description is available, align with its key requirements.
- End with a clear call-to-action and a polite closing sentence, but DO NOT include any signature, sign-off phrase (such as "Best regards") or the candidate name.

Job description (if any):
"""
${jobDescription}
"""

Return only valid HTML paragraphs (<p> ... </p>), no greetings outside the letter body, no subject line, and no signature block.`;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: 'You write concise, professional email cover letters for job applications.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 450,
    });

    const content = response.choices?.[0]?.message?.content || '';
    let trimmed = content.trim();

    // Safety: strip any paragraph that looks like a sign-off or bare
    // candidate name, in case the model still adds it.
    trimmed = trimmed.replace(/<p>[^<]*(Best regards|Regards|Sincerely)[^<]*<\/p>/gi, '');
    trimmed = trimmed.replace(new RegExp(`<p>\\s*${userName}\\s*<\\/p>`, 'gi'), '');
    if (!trimmed) {
      return buildFallbackCoverLetter({ profile, job });
    }
    return trimmed;
  } catch (err) {
    console.error('OpenAI cover letter generation failed, using fallback template:', err);
    return buildFallbackCoverLetter({ profile, job });
  }
}
