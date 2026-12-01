import type { CountryId } from '@/lib/planning/types';

export interface KnowledgeSource {
  id: string;
  title: string;
  country: CountryId;
  jurisdiction: string;
  topic: string;
  summary: string;
  url: string;
  verification: 'reference_entry_point' | 'stale';
  limitations: string;
}

const CA = 'https://www.canada.ca/en/services/immigration-citizenship.html';
const ON = 'https://www.ontario.ca/';
const JB = 'https://www.jobbank.gc.ca/';
const UK = 'https://www.gov.uk/browse/visas-immigration';
const DE = 'https://www.make-it-in-germany.com/en';

const LIMIT = 'Reference entry point — verify at source. General information only; details change and depend on your situation.';

const k = (
  id: string,
  country: CountryId,
  jurisdiction: string,
  topic: string,
  title: string,
  summary: string,
  url: string,
): KnowledgeSource => ({ id, country, jurisdiction, topic, title, summary, url, verification: 'reference_entry_point', limitations: LIMIT });

/**
 * 30 general, non-numeric records. Summaries are written in our own words and avoid
 * fees, thresholds, timelines and program names we cannot verify.
 */
export const KNOWLEDGE: KnowledgeSource[] = [
  k('kb-ca-01', 'canada', 'Canada (federal)', 'case', 'Government of Canada: Immigration and citizenship', 'The federal entry point for immigration, visas, status and citizenship information. Start here to confirm which official pages apply to you.', CA),
  k('kb-ca-02', 'canada', 'Canada (federal)', 'case', 'Preparing documents for your move to Canada', 'Official pages explain which identity and civil documents people commonly need. Keep originals safe and organised before you travel.', CA),
  k('kb-ca-03', 'canada', 'Canada (federal)', 'translation', 'Translations of documents for immigration', 'Some official processes ask for translations made by a qualified translator. Check the exact rules on the official page before paying for one.', CA),
  k('kb-ca-04', 'canada', 'Canada (federal)', 'credentials', 'Getting foreign credentials recognised in Canada', 'Explains that recognition of education and professional credentials is handled by different bodies depending on your field and province.', CA),
  k('kb-ca-05', 'canada', 'Canada (federal)', 'community', 'Free services for newcomers', 'Describes government-funded settlement services that help newcomers with language, jobs and daily life. Use the official finder to locate services.', CA),
  k('kb-ca-06', 'canada', 'Canada (federal)', 'esl', 'Language training for newcomers', 'Explains that free language classes exist for many newcomers and how to find an assessment. Eligibility depends on status, so confirm at source.', CA),
  k('kb-ca-07', 'canada', 'Canada (federal)', 'case', 'Social Insurance Number basics', 'You generally need a Social Insurance Number to work in Canada. The official page lists who can apply and what to bring.', CA),
  k('kb-ca-08', 'canada', 'Canada (federal)', 'benefits', 'Benefits and services for newcomers', 'Federal benefits exist for families, workers and others. Each has its own rules. This entry point helps you find what to investigate.', CA),
  k('kb-ca-09', 'canada', 'Canada (federal)', 'case', 'Permanent residence and citizenship pathways', 'An overview of long-term status options. Rules are detailed and personal — talk to a licensed professional for advice about your case.', CA),
  k('kb-ca-10', 'canada', 'Canada (federal)', 'case', 'Protecting yourself from immigration fraud', 'Explains how to recognise scams and who is authorised to give paid immigration advice. Never pay someone who promises a guaranteed result.', CA),
  k('kb-ca-11', 'canada', 'Canada (federal)', 'jobs', 'Job Bank: job search and labour market information', 'The federal job board with job postings, career planning tools and general information about occupations.', JB),
  k('kb-ca-12', 'canada', 'Canada (federal)', 'jobs', 'Job Bank: explore careers by occupation', 'Shows general information about occupations, including typical duties and whether a job is regulated in a province.', JB),
  k('kb-ca-13', 'canada', 'Canada (federal)', 'interview', 'Job Bank: resumes, cover letters and interviews', 'General tips for writing Canadian-style resumes and preparing for interviews.', JB),
  k('kb-ca-14', 'canada', 'Canada (federal)', 'housing', 'Finding a place to live as a newcomer', 'General information on renting, temporary housing and your rights and duties as a tenant. Settlement agencies can help you search.', CA),
  k('kb-on-01', 'canada', 'Ontario', 'benefits', 'Ontario: health coverage for residents', 'Ontario has a public health insurance plan. The provincial site explains who can apply and which documents to bring.', ON),
  k('kb-on-02', 'canada', 'Ontario', 'credentials', 'Ontario: working in a regulated profession', 'Many professions in Ontario are regulated by their own body. The provincial site explains how to find your regulator and start licensing.', ON),
  k('kb-on-03', 'canada', 'Ontario', 'credentials', 'Ontario: bridging training for internationally trained people', 'Describes bridging programs that help internationally trained people get local experience and licensing. Availability varies by field.', ON),
  k('kb-on-04', 'canada', 'Ontario', 'housing', 'Ontario: renting a home and tenant rights', 'Explains the rights and duties of tenants and landlords in Ontario and where to get help with a housing problem.', ON),
  k('kb-on-05', 'canada', 'Ontario', 'esl', 'Ontario: adult language and learning', 'Information on adult learning, including language classes run through school boards and community groups.', ON),
  k('kb-on-06', 'canada', 'Ontario', 'community', 'Ontario: newcomer settlement support', 'Points to provincial information for newcomers, including settlement help and community services.', ON),
  k('kb-uk-01', 'uk', 'United Kingdom', 'case', 'GOV.UK: Visas and immigration', 'The official UK entry point for visas, immigration status and staying in the UK. Check which guidance applies to your visa type.', UK),
  k('kb-uk-02', 'uk', 'United Kingdom', 'jobs', 'GOV.UK: Working in the UK', 'Official guidance about the right to work and work-related visas. Employers may ask you to prove your right to work.', UK),
  k('kb-uk-03', 'uk', 'United Kingdom', 'credentials', 'GOV.UK: Professional qualifications', 'Explains that some professions need registration with a UK regulator before you can practise. Check with the regulator for your field.', UK),
  k('kb-uk-04', 'uk', 'United Kingdom', 'benefits', 'GOV.UK: Benefits and public funds', 'Some visas limit access to public funds. Read the official guidance before applying for any benefit.', UK),
  k('kb-uk-05', 'uk', 'United Kingdom', 'housing', 'GOV.UK: Renting and right to rent', 'Landlords in England check a tenant’s right to rent. Official guidance explains what to expect.', UK),
  k('kb-de-01', 'germany', 'Germany', 'case', 'Make it in Germany: official portal for skilled workers', 'The German government portal for people moving to work, study or train in Germany. Start here for official steps.', DE),
  k('kb-de-02', 'germany', 'Germany', 'credentials', 'Make it in Germany: recognition of qualifications', 'Explains how foreign qualifications can be compared with German ones and which bodies are responsible.', DE),
  k('kb-de-03', 'germany', 'Germany', 'esl', 'Make it in Germany: learning German', 'Information on learning German before and after arrival, and why language skills matter for work and daily life.', DE),
  k('kb-de-04', 'germany', 'Germany', 'case', 'Make it in Germany: first steps after arrival', 'General information on registering your address, health insurance and opening a bank account after you arrive.', DE),
  k('kb-de-05', 'germany', 'Germany', 'jobs', 'Make it in Germany: studying and working', 'Information for international students about studying in Germany and working during and after studies.', DE),
];

export const KB_BY_ID = new Map(KNOWLEDGE.map((s) => [s.id, s]));

const tokenize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

/** Local full-text fallback: simple term-overlap ranking with filters. */
export function searchKnowledge(
  query: string,
  opts: { country?: CountryId; topic?: string; sources?: KnowledgeSource[] } = {},
): KnowledgeSource[] {
  const terms = tokenize(query);
  const pool = (opts.sources ?? KNOWLEDGE).filter(
    (s) => (!opts.country || s.country === opts.country) && (!opts.topic || s.topic === opts.topic),
  );
  return pool
    .map((s) => {
      const hay = tokenize(`${s.title} ${s.summary} ${s.topic}`);
      const score = terms.reduce((n, t) => n + hay.filter((h) => h.startsWith(t) || t.startsWith(h)).length, 0);
      return { s, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.s);
}
