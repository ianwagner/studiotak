import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const campfireLearnSlugs = [
  "campfire-vs-adcreative-ai",
  "campfire-vs-unlimited-design-subscriptions",
  "how-to-request-edits-on-an-ad-walkthrough",
  "campfire-vs-design-pickle-which-creative-partner-is-right-for-meta-ads",
  "campfire-vs-superside-which-creative-partner-is-right-for-meta-ads",
  "when-to-bring-in-a-meta-creative-partner-before-black-friday",
  "the-bfcm-meta-creative-timeline-when-to-do-what",
  "creative-fatigue-during-bfcm-is-predictable-heres-how-to-stay-ahead-of-it",
  "why-most-brands-run-out-of-creative-before-black-friday-is-over",
  "how-to-identify-and-expand-high-performing-audiences-on-meta",
  "how-to-scale-meta-ads-without-sacrificing-quality",
  "how-to-build-a-meta-creative-pipeline-before-black-friday-hits",
  "why-meta-creative-diversity-matters-more-after-andromeda",
  "what-high-performing-performance-creative-needs-to-do-in-the-first-3-seconds",
  "what-does-good-branded-creative-look-like-on-meta",
  "when-it-makes-sense-to-bring-in-a-partner-for-meta-creative",
  "why-templates-dont-work-when-performance-is-the-goal",
  "why-ads-stop-working-on-meta-even-when-they-look-fine",
  "what-to-look-for-in-meta-ad-testing-services",
  "the-complete-guide-to-meta-ad-creative-testing-services",
  "what-to-know-about-meta-ad-creative-services",
  "why-general-design-production-breaks-down-on-meta",
  "why-good-design-still-fails-on-meta",
  "why-meta-creative-needs-a-different-kind-of-production-partner",
  "why-scaling-meta-creative-suddenly-feels-harder-than-it-used-to",
  "how-many-ads-do-you-really-need-to-run-on-meta-as-you-scale",
  "what-role-do-branded-ads-actually-play-in-meta-performance",
  "do-you-need-branded-ads-on-meta-as-you-scale"
];

/** @type {(phase: string) => import('next').NextConfig} */
const nextConfig = (phase) => ({
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  async redirects() {
    return [
      {
        source: "/campfire",
        destination: "https://campfireads.io/",
        permanent: true
      },
      {
        source: "/campfire/demo",
        destination: "https://campfireads.io/demo/",
        permanent: true
      },
      ...["agencies", "brands", "growth"].map((audience) => ({
        source: `/campfire/${audience}`,
        destination: "https://campfireads.io/#built-for",
        permanent: true
      })),
      {
        source: "/campfire/ai-instructions",
        destination: "https://campfireads.io/llms.txt",
        permanent: true
      },
      ...campfireLearnSlugs.map((slug) => ({
        source: `/learn/${slug}`,
        destination: `https://campfireads.io/learn/${slug}`,
        permanent: true
      }))
    ];
  },
  experimental: {
    typedRoutes: true
  }
});

export default nextConfig;
