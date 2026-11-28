export type HomeIconName = "compass" | "cap" | "warning" | "network" | "check";

export type HomeTopic = {
  id: string;
  label: string;
  description: string;
  icon: HomeIconName;
  prompt: string;
};

export const topics: HomeTopic[] = [
  {
    id: "skill",
    label: "Learn a skill",
    description: "Simple, step-by-step guidance to build everyday skills.",
    icon: "cap",
    prompt: "What skill would you like to learn?",
  },
  {
    id: "scam",
    label: "Check for a scam",
    description: "Spot warning signs and get a clear, trusted answer.",
    icon: "warning",
    prompt: "What message or offer would you like to check?",
  },
  {
    id: "service",
    label: "Find a public service",
    description: "Find the right service and learn how to use it.",
    icon: "network",
    prompt: "Which public service do you need help finding?",
  },
];

export const recentAnswers = [
  "Is this job offer legitimate?",
  "How do I apply for a local service?",
];
