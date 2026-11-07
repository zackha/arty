// JSON-LD for search engines and AI answers, in schema.org's vocabulary
export const useStructuredData = (data: Record<string, unknown>) =>
  useHead({ script: [{ type: "application/ld+json", textContent: { "@context": "https://schema.org", ...data } }] });

// A page's questions and answers, as an FAQPage
export const useFaqStructuredData = (items: { question: string; answer: string }[]) =>
  useStructuredData({
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
  });
