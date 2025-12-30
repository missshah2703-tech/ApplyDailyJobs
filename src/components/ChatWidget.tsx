import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send } from "lucide-react";
import { API_BASE_URL } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  keywords?: string[];
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "what-is-applydailyjobs",
    question: "What is ApplyDailyJobs.com and how does it work?",
    answer:
      "ApplyDailyJobs.com is a job automation helper. You create an account, complete your profile, and we send you curated job openings based on your preferences. On paid plans, we can also auto-apply to jobs using your Gmail account and send you proof emails.",
    keywords: ["what is applydailyjobs", "how it works", "how does this work"],
  },
  {
    id: "free-trial",
    question: "How does the free trial work?",
    answer:
      "The free trial gives you a limited number of days and jobs where we send you curated job alerts on WhatsApp. It is for testing the service only and does not include full auto-apply like paid plans.",
    keywords: ["free trial", "trial", "free plan"],
  },
  {
    id: "connect-gmail",
    question: "How can I connect my Gmail for auto-apply?",
    answer:
      "After logging in, go to the Dashboard and choose a paid auto-apply plan. Then click the button to connect your Gmail account and follow the Google permission steps. Once connected and your profile is complete, we can start applying to jobs for you.",
    keywords: ["connect gmail", "gmail connect", "auto apply gmail"],
  },
  {
    id: "start-stop-automation",
    question: "How can I start or stop daily job automation?",
    answer:
      "From your Dashboard, you can turn daily job automation on or off. When it is on, we send daily jobs and, for paid plans, auto-apply. When you pause it, we stop sending and applying until you resume.",
    keywords: ["pause automation", "stop automation", "daily jobs on off", "start automation"],
  },
  {
    id: "delete-account",
    question: "How can I delete my account?",
    answer:
      "Right now, account deletion is handled by our support team. Please send us a message from the Contact page using the same email you used to sign up and clearly mention that you want to delete your ApplyDailyJobs.com account. We will process the deletion and confirm.",
    keywords: ["delete account", "remove account", "close account", "delete my account", "delete acc"],
  },
  {
    id: "whatsapp-alerts",
    question: "How are WhatsApp job alerts sent?",
    answer:
      "We send WhatsApp job alerts from our official WhatsApp business number using the WhatsApp Cloud API. Make sure your profile has the correct WhatsApp number with country code, without plus sign or spaces, and that you have not blocked our business account.",
    keywords: ["whatsapp alerts", "whatsapp jobs", "job alerts"],
  },
  {
    id: "plans-pricing",
    question: "What are the paid plans and pricing?",
    answer:
      "Paid plans unlock automatic job applications using your Gmail, higher daily job limits, and more control. For current pricing details, please check the Pricing page on ApplyDailyJobs.com because plans and offers can change over time.",
    keywords: ["pricing", "paid plan", "plans", "fees"],
  },
  {
    id: "contact-support",
    question: "How can I contact support?",
    answer:
      "You can contact support any time from the Contact page on ApplyDailyJobs.com. Fill the form with your name, email, WhatsApp number, and your question. Our team will reply as soon as possible.",
    keywords: ["contact", "support", "help", "customer care"],
  },
  {
    id: "how-to-signup",
    question: "How do I create an account?",
    answer:
      "Go to ApplyDailyJobs.com and click on the Sign Up button. Enter your name, email, WhatsApp number, and password, then submit the form. After that, log in and complete your profile so we can send you the right jobs.",
    keywords: ["sign up", "signup", "create account", "register"],
  },
  {
    id: "how-to-login",
    question: "How do I log in?",
    answer:
      "Click on the Login button on ApplyDailyJobs.com, enter the email and password you used during sign up, and press Login. If you forgot your password, use the Forgot Password option (if available) or contact support from the Contact page.",
    keywords: ["login", "log in", "sign in"],
  },
  {
    id: "edit-profile",
    question: "How can I edit my profile details?",
    answer:
      "After logging in, open the Dashboard and go to the Edit Profile section. There you can update your name, WhatsApp number, current location, preferred location, designation, job type, and resume.",
    keywords: ["edit profile", "update profile", "change details"],
  },
  {
    id: "change-whatsapp-number",
    question: "How can I change my WhatsApp number?",
    answer:
      "Open the Edit Profile page and update your WhatsApp number field. Use country code plus number without plus sign or spaces (for example 971501234567). Save the changes so future alerts go to the new number.",
    keywords: ["change whatsapp", "update whatsapp", "whatsapp number"],
  },
  {
    id: "resume-upload",
    question: "How do I upload or change my resume?",
    answer:
      "In the Edit Profile section, you can upload your resume file or update the link, depending on the current design. Make sure the resume is clear, up to date, and in a common format like PDF.",
    keywords: ["upload resume", "change resume", "cv"],
  },
  {
    id: "when-jobs-sent",
    question: "When will I receive daily jobs?",
    answer:
      "Daily job alerts are usually processed once per day around the scheduled time configured by the system (for example, around 9 PM). As long as your profile is complete, your plan is active, and automation is turned on, you will keep receiving jobs within that daily window.",
    keywords: ["when jobs", "what time", "daily jobs time", "9 pm"],
  },
  {
    id: "countries-supported",
    question: "Which locations or countries does ApplyDailyJobs.com support?",
    answer:
      "ApplyDailyJobs.com focuses on sending jobs based on the locations and designations you select in your profile. For exact supported locations, please check the job descriptions you receive and adjust your current and preferred locations accordingly.",
    keywords: ["country", "location", "city", "which country"],
  },
  {
    id: "safety-privacy",
    question: "Is my data and Gmail access safe?",
    answer:
      "We use secure connections and follow privacy best practices. Gmail access is handled via Google's official OAuth flow and can be revoked from your Google account at any time. For full details, please read the Privacy Policy page on ApplyDailyJobs.com.",
    keywords: ["safe", "safety", "privacy", "secure", "gmail access"],
  },
  {
    id: "refund-policy",
    question: "What is your refund policy?",
    answer:
      "Refunds are handled according to the Refund Policy page on ApplyDailyJobs.com. Please read that page carefully for conditions and, if you still have questions, contact support using the Contact page.",
    keywords: ["refund", "money back", "cancel plan"],
  },
  {
    id: "difference-free-paid",
    question: "What is the difference between free trial and paid plans?",
    answer:
      "The free trial gives you a limited number of days and jobs only for testing WhatsApp job alerts. Paid plans usually include automatic job applications through your Gmail account, higher job limits, and more consistent daily service. For latest details, see the Pricing page.",
    keywords: ["difference free paid", "free vs paid", "compare plans"],
  },
  {
    id: "why-no-whatsapp",
    question: "I am not receiving WhatsApp messages. What should I check?",
    answer:
      "First, confirm that your WhatsApp number in the profile has the correct country code and no plus sign or spaces. Make sure you have not blocked our business number and that WhatsApp is working on your phone. If messages are still missing, contact support with your registered email and WhatsApp number.",
    keywords: ["not receiving whatsapp", "no message", "whatsapp not coming"],
  },
  {
    id: "how-to-run-service",
    question: "What do I need to do daily to keep the service running?",
    answer:
      "Normally you do not need to do anything daily. Just keep your profile updated, make sure your plan is active, and ensure automation is turned on from the Dashboard. We handle the daily job fetching and, on paid plans, the auto-apply process in the background.",
    keywords: ["how to run", "daily work", "do i need to open"],
  },
  {
    id: "change-plan",
    question: "How can I upgrade or change my plan?",
    answer:
      "Go to the Pricing page or your Dashboard and select the new plan you want. Follow the payment steps to upgrade. For special changes or questions, contact support from the Contact page.",
    keywords: ["upgrade", "change plan", "upgrade plan"],
  },
  {
    id: "job-guarantee",
    question: "Do you guarantee a job?",
    answer:
      "No, ApplyDailyJobs.com does not guarantee that you will get a job. We help you by finding relevant openings and, on paid plans, applying to them for you. The final hiring decision always depends on the employer.",
    keywords: ["guarantee job", "job guarantee", "will i get job"],
  },
  {
    id: "language-support",
    question: "In which language will I get support and messages?",
    answer:
      "The website, chatbot, and most communication are in English. Some WhatsApp messages may use simple English with a few local phrases, but the main instructions remain in English.",
    keywords: ["language", "hindi", "english"],
  },
];

function findFaqItem(message: string): FaqItem | null {
  const text = message.toLowerCase();

  for (const item of FAQ_ITEMS) {
    if (item.keywords && item.keywords.some((k) => text.includes(k))) {
      return item;
    }
  }

  return (
    FAQ_ITEMS.find((item) =>
      item.question.toLowerCase().includes(text)
    ) || null
  );
}

const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Hi! I am the ApplyDailyJobs.com assistant. Type a keyword (for example: free trial, delete account, WhatsApp, Gmail) and then select one question from the suggested list below to see its answer.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesContainerRef = useRef<HTMLDivElement | null>(null);

  const filteredFaqs: FaqItem[] =
    input.trim().length < 2
      ? []
      : FAQ_ITEMS.filter((item) => {
          const text = input.toLowerCase();
          return (
            item.question.toLowerCase().includes(text) ||
            (item.keywords && item.keywords.some((k) => text.includes(k)))
          );
        }).slice(0, 50);

  const handleSuggestionClick = (item: FaqItem) => {
    setMessages((prev) => [
      ...prev,
      { role: "user", content: item.question },
      { role: "assistant", content: item.answer },
    ]);
    setInput("");
  };

  useEffect(() => {
    if (messagesContainerRef.current) {
      const el = messagesContainerRef.current;
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isOpen]);

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    // Users can only send questions by clicking on a suggested item.
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <Card className="w-80 h-96 flex flex-col border-primary/30 shadow-xl bg-background/95 backdrop-blur">
          <div className="px-3 py-2 border-b flex items-center justify-between bg-gradient-to-r from-primary/90 to-secondary/90 text-white rounded-t-md">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 rounded-full bg-white/10 flex items-center justify-center">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-semibold">ApplyDailyJobs Assistant</span>
                <span className="text-[10px] text-white/80">Ask anything about this website</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div
            ref={messagesContainerRef}
            className="flex-1 overflow-y-auto px-3 py-2 space-y-2 text-sm"
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-muted text-foreground rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {isSending && (
              <div className="text-[11px] text-muted-foreground">Typing...</div>
            )}
          </div>

          {filteredFaqs.length > 0 && (
            <div className="px-3 pb-2 pt-1 border-t bg-background/80">
              <p className="text-[10px] font-medium text-muted-foreground mb-1">
                Suggested questions (type to search)
              </p>
              <div className="max-h-32 overflow-y-auto flex flex-col gap-1">
                {filteredFaqs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSuggestionClick(item)}
                    className="w-full rounded-md border border-border/60 bg-background px-2 py-1 text-[10px] text-left text-muted-foreground hover:bg-primary/5 hover:text-foreground transition-colors"
                  >
                    {item.question}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSend} className="border-t px-2 py-2 flex items-center gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type to search questions..."
              className="h-8 text-xs"
            />
          </form>
        </Card>
      )}

      <Button
        size="icon"
        className="h-12 w-12 rounded-full shadow-lg bg-primary text-primary-foreground hover:scale-105 transition-transform"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
      </Button>
    </div>
  );
};

export default ChatWidget;
