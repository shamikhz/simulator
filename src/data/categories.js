export const CATEGORIES = [
  {
    id: "career",
    slug: "career",
    name: "Career Decisions",
    shortName: "Career",
    tagline: "Compare jobs, freelancing, career breaks, and learning new skills before you decide.",
    description:
      "See how a career move affects your monthly pay, free time, savings buffer, and future earnings over 3 to 60 months.",
    iconName: "Briefcase",
    accentColor: "indigo",
    decisionQuestions: [
      "Should I leave my job to freelance?",
      "Is a new job offer better after extra expenses?",
      "How long will my savings last during a career break?",
    ],
  },
  {
    id: "money",
    slug: "money",
    name: "Money Decisions",
    shortName: "Money",
    tagline: "Compare saving vs. spending, paying off debt, renting vs. buying, and monthly budgets.",
    description:
      "See the real cost of big purchases, compare ways to clear debt faster, plan an emergency fund, and test renting vs. buying a home.",
    iconName: "Wallet",
    accentColor: "cyan",
    decisionQuestions: [
      "Should I pay off my loan early or invest the extra money?",
      "Is renting or buying better for me right now?",
      "Which debt payoff plan saves me the most money?",
    ],
  },
  {
    id: "business",
    slug: "business",
    name: "Business Decisions",
    shortName: "Business",
    tagline: "Check startup cash needs, product prices, hiring vs. outsourcing, and ad budgets.",
    description:
      "Test your business numbers before spending money: see how much cash you need to start, how many sales break even, and whether to hire or outsource.",
    iconName: "TrendingUp",
    accentColor: "emerald",
    decisionQuestions: [
      "How much money do I need before quitting my job to start a business?",
      "Will raising my price make more profit or lose too many buyers?",
      "Is it cheaper to hire a full-time worker or pay a freelancer?",
    ],
  },
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

export function getCategoryById(id) {
  return CATEGORY_MAP[id] || null;
}
