import express from 'express';
import dotenv from 'dotenv';
import OpenAI from 'openai';

import { requireAuth } from '../services/middleware.js';

dotenv.config();

const router = express.Router();

const apiKey = process.env.OPENAI_API_KEY;
console.log('[chat] OPENAI_API_KEY present in process.env:', !!apiKey);
let client = null;

function getClient() {
  if (!apiKey) {
    console.log('[chat] No OPENAI_API_KEY found, using fixed overview answers only.');
    return null;
  }
  if (!client) {
    console.log('[chat] Creating OpenAI client for chatbot.');
    client = new OpenAI({ apiKey });
  }
  return client;
}

// Lightweight support chatbot for ApplyDailyJobs.com
// POST /api/chat
router.post('/', async (req, res) => {
  try {
    const { message, history } = req.body || {};

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ message: 'Missing message' });
    }

    const openai = getClient();

    // If OpenAI is not configured, return a helpful fixed reply
    if (!openai) {
      return res.json({
        answer:
          'Here is a quick overview of ApplyDailyJobs.com in English.\n\nApplyDailyJobs.com helps job seekers save time by sending curated job openings and, on paid plans, automatically applying to jobs using your Gmail account. You can create an account, complete your profile (name, WhatsApp number in international format, current and preferred location, designation, job type, and resume), choose a plan, connect Gmail for auto-apply, and receive daily job updates on WhatsApp and email. For any specific questions or issues, please use the Contact page on the website.',
      });
    }

    const systemPrompt =
      'You are ApplyDailyJobs Assistant, an expert support bot for ApplyDailyJobs.com. Always respond in clear English only. ' +
      'Your job is to explain every part of the ApplyDailyJobs.com website and service from A to Z: who it is for (job seekers), how to sign up, how to log in, how to complete the profile, how to add the correct WhatsApp number (with country code, without spaces or plus sign), how free daily job alerts work, how paid auto-apply plans work, how to connect Gmail for auto-apply, how the dashboard works, how to pause or resume automation, basic pricing concepts, and the purpose of legal pages (Terms & Conditions, Privacy Policy, Refund Policy, Shipping/Delivery Policy, Contact page). ' +
      'Answer only questions related to ApplyDailyJobs.com, job alerts, job applications, free trial, paid auto-apply, payments, privacy, account settings, and general usage of this website. ' +
      'If the user asks about anything unrelated (for example: politics, personal life advice, unrelated coding questions, generic news, or other websites), politely say you can only help with ApplyDailyJobs.com related questions. ' +
      'Be honest about limits: explain that ApplyDailyJobs.com helps with finding and applying to jobs, but does not guarantee a job offer. ' +
      'Keep answers clear, structured, and helpful. Where useful, give short step-by-step instructions (1, 2, 3) so users can follow easily. ' +
      'Never generate harmful, hateful, violent, or adult content.';

    const messages = [
      { role: 'system', content: systemPrompt },
    ];

    if (Array.isArray(history)) {
      for (const item of history) {
        if (!item || typeof item !== 'object') continue;
        const role = item.role === 'assistant' ? 'assistant' : 'user';
        if (typeof item.content === 'string' && item.content.trim()) {
          messages.push({ role, content: item.content.trim() });
        }
      }
    }

    messages.push({ role: 'user', content: message.trim() });

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.5,
      max_tokens: 350,
    });

    const answer = completion.choices?.[0]?.message?.content?.trim() ||
      'Sorry, I could not load an exact answer right now. Please try again in a moment, or contact us through the Contact page on ApplyDailyJobs.com.';

    res.json({ answer });
  } catch (err) {
    console.error('Chatbot error:', err);
    res.status(500).json({
      message:
        'I had trouble generating an answer just now. Please try again in a moment or contact us through the Contact page on ApplyDailyJobs.com for help.',
    });
  }
});

export { router };
