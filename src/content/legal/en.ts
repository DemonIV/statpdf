import type { GuideBlock } from "@/content/guides/types";
import type { LegalContentMap, LegalContext } from "./types";

// English legal texts. Mirrors tr.ts: every statement about third parties is
// conditional on the service actually being configured.

const when = (cond: boolean, ...blocks: GuideBlock[]): GuideBlock[] => (cond ? blocks : []);

function controller(ctx: LegalContext): string {
  return ctx.address ? `${ctx.operator}, ${ctx.address}` : ctx.operator;
}

function emailLink(ctx: LegalContext): string {
  return ctx.email ? `[[mailto:${ctx.email}|${ctx.email}]]` : `the [[${ctx.paths.contact}|contact page]]`;
}

function googleNames(ctx: LegalContext): string[] {
  const names: string[] = [];
  if (ctx.services.analytics) names.push("Google Analytics 4");
  if (ctx.services.ads) names.push("Google Ads");
  if (ctx.services.adsense) names.push("Google AdSense");
  return names;
}

export function buildEnLegal(ctx: LegalContext): LegalContentMap {
  const google = googleNames(ctx);
  const anyGoogle = google.length > 0;
  const advertising = ctx.services.ads || ctx.services.adsense;
  const contact = emailLink(ctx);
  const n = (i: number) => (anyGoogle ? i + 1 : i);

  const consentSentence =
    ctx.consentMode === "advanced"
      ? "Until you consent, Google tags neither set nor read cookies; under Google Consent Mode v2 they only send cookieless signals that carry no identifier (for example, that a page loaded and what the consent state is)."
      : "Until you consent, Google tags are not loaded at all and your browser sends no request to Google.";

  const cookieRows: string[][] = [
    ["statpdf-theme", "This site (local storage)", "Remembers your light or dark theme.", "Until you clear it", "Necessary"],
    ...(anyGoogle
      ? [["statpdf-consent", "This site (local storage)", "Remembers your cookie choice.", "Until you clear it", "Necessary"]]
      : []),
    ...(ctx.services.analytics
      ? [
          ["_ga", "Google Analytics", "Stores a random ID to tell visitors apart.", "2 years", "Analytics"],
          ["_ga_<id>", "Google Analytics", "Keeps session state.", "2 years", "Analytics"],
        ]
      : []),
    ...(ctx.services.ads
      ? [["_gcl_au", "Google Ads", "Matches ad clicks with conversions.", "90 days", "Advertising"]]
      : []),
    ...(ctx.services.adsense
      ? [
          ["__gads, __gpi", "Google AdSense", "Measures ad impressions and frequency.", "Up to 13 months", "Advertising"],
          ["IDE, test_cookie", "Google (doubleclick.net)", "Personalizes and measures ads; checks cookie support.", "Up to 13 months", "Advertising"],
        ]
      : []),
  ];

  return {
    about: {
      title: "About",
      description: `${ctx.site} offers free statistics calculators for academic research and PDF tools that run in your browser.`,
      blocks: [
        {
          type: "p",
          text: `${ctx.site} brings together two everyday needs of students, researchers and academics writing theses and papers: analysing data correctly and reporting it in APA style, and getting documents ready to submit. The site has ${ctx.statsCount} statistics tools and ${ctx.pdfCount} PDF tools.`,
        },
        { type: "h2", text: "Why two families of tools?" },
        {
          type: "p",
          text: "PDF has two meanings: in statistics it is a probability density function, on a computer it is the Portable Document Format. The end of a research project usually needs both: the analyses are run, then the findings are handed in as a PDF.",
        },
        { type: "h2", text: "Principles" },
        {
          type: "ul",
          items: [
            "Your data and files stay with you. Calculations and PDF operations run in your browser; the data you enter and the files you choose are not uploaded to our server.",
            "Verifiable calculations. The statistics engine is covered by automated tests that compare it with reference values produced by SciPy and with published critical value tables.",
            "Report-ready output. Every test returns degrees of freedom, p-value, effect size and confidence interval, plus a sentence in APA 7 style.",
            "No sign-up. No tool requires an account.",
          ],
        },
        { type: "h2", text: "Limits" },
        {
          type: "p",
          text: `The tools are built to make your analyses easier and to help you check them; they do not replace a statistician or your supervisor. Before reporting a result, make sure the test and its assumptions fit your study. See the [[${ctx.paths.terms}|terms of use]] for details.`,
        },
        { type: "h2", text: "Get in touch" },
        {
          type: "p",
          text: `For bug reports, tool suggestions or questions about the calculations, write to ${contact}.`,
        },
      ],
    },

    contact: {
      title: "Contact",
      description: `Contact ${ctx.site}: bug reports, tool suggestions, personal data requests and other questions.`,
      blocks: [
        ctx.email
          ? {
              type: "p",
              text: `You can reach us by email at ${contact}. We usually reply within a few working days.`,
            }
          : {
              type: "p",
              text: "The contact address has not been published yet. It will be added to this page shortly.",
            },
        { type: "h2", text: "Reporting a bug" },
        { type: "p", text: "To help us find the problem quickly, please include:" },
        {
          type: "ul",
          items: [
            "The name or address of the tool you used,",
            "The result you expected and the result you got (attach SPSS, R or jamovi output for comparison if you have it),",
            "Your browser and device.",
          ],
        },
        {
          type: "p",
          text: "Please do not attach research data or PDFs that contain personal information. A small, anonymous example that shows the problem is usually enough.",
        },
        { type: "h2", text: "Personal data requests" },
        {
          type: "p",
          text: `Write to the same address to exercise your rights under the GDPR or Turkish data protection law (KVKK). Include your name, a way to contact you and your request. The [[${ctx.paths.privacy}|privacy policy]] explains which data is processed.`,
        },
        ...when(Boolean(ctx.address), { type: "h2", text: "Address" }, { type: "p", text: controller(ctx) }),
      ],
    },

    privacy: {
      title: "Privacy policy",
      description: `${ctx.site} privacy policy: what data is processed, why, on what legal basis, where it goes and what your rights are.`,
      dated: true,
      blocks: [
        {
          type: "p",
          text: `This policy explains how personal data is processed when you use ${ctx.site} at ${ctx.url}. It is the information notice required by Article 13 of the EU General Data Protection Regulation (GDPR) and Article 10 of Turkish Law No. 6698 on the Protection of Personal Data (KVKK).`,
        },
        { type: "h2", text: "1. Controller" },
        { type: "p", text: `Controller: ${controller(ctx)}. Contact: ${contact}.` },
        { type: "h2", text: "2. In short" },
        {
          type: "ul",
          items: [
            "There are no accounts, sign-ups or registration forms; we never ask for your name or email.",
            "Data you enter into the statistics tools and files you choose in the PDF tools are processed in your browser; they are not sent to or stored on our server.",
            anyGoogle
              ? `Non-essential cookies (${google.join(", ")}) only run with your consent.`
              : "The site uses no third-party analytics or advertising cookies.",
          ],
        },
        { type: "h2", text: "3. Data processed in your browser" },
        {
          type: "p",
          text: "Numbers and variable names you paste into the calculators and the PDF, image or Word files you choose are processed only in your device's memory, inside your browser. Output files are created on your device as well. Because this data never reaches us, we do not process it as personal data. It is cleared from memory when you close the page.",
        },
        {
          type: "p",
          text: "When you use the OCR (text recognition) tool, the recognition model for the language you choose is downloaded from a content delivery network (jsDelivr by default). Your file is not sent with that request; only your browser's standard connection details (IP address, browser type) are.",
        },
        { type: "h2", text: "4. Server logs" },
        {
          type: "p",
          text: "The hosting provider keeps your IP address, the requested address, the time and browser details in technical logs for a short period on every page request. The logs are used to keep the site secure and to detect abuse and errors, and are deleted automatically at the end of the provider's retention period.",
        },
        { type: "p", text: "Legal basis: legitimate interests (GDPR Art. 6(1)(f); KVKK Art. 5(2)(f))." },
        { type: "h2", text: "5. Preferences stored in your browser" },
        {
          type: "p",
          text: `Your theme choice${anyGoogle ? " and your cookie choice are" : " is"} kept in your browser's local storage. This is not sent to the server and is needed for the site to work the way you asked.`,
        },
        ...when(
          anyGoogle,
          { type: "h2", text: "6. Analytics and advertising (Google)" },
          {
            type: "p",
            text: `The site uses the following Google services: ${google.join(", ")}. For users in the European Economic Area and Turkey, the provider is Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Ireland.`,
          },
          {
            type: "ul",
            items: [
              ...(ctx.services.analytics
                ? [
                    "Google Analytics 4 measures which pages are visited, which tools are used (for example, that a calculation was completed), approximate location (country or city), device and browser type. Google truncates IP addresses and does not store them. The data you enter and the contents of your files are never sent to Google.",
                  ]
                : []),
              ...(ctx.services.ads
                ? ["Google Ads measures whether visits from Google ads lead to someone using a tool (a conversion)."]
                : []),
              ...(ctx.services.adsense
                ? [
                    "Google AdSense shows ads on the site. If you consent, ads may be personalized to your interests; you can turn personalization off in Google's ad settings at [[https://adssettings.google.com|adssettings.google.com]].",
                  ]
                : []),
            ],
          },
          {
            type: "p",
            text: `${consentSentence} You can withdraw consent at any time through the "Cookie preferences" link at the bottom of every page. The cookies involved are listed in the [[${ctx.paths.cookies}|cookie policy]].`,
          },
          {
            type: "p",
            text: "Legal basis: your consent (GDPR Art. 6(1)(a); KVKK Art. 5(1)). Refusing consent does not limit any feature of the site.",
          },
        ),
        { type: "h2", text: `${n(6)}. International transfers` },
        {
          type: "p",
          text: anyGoogle
            ? "The hosting provider and Google may process data on servers outside your country, including in the United States. Transfers of hosting logs rely on standard contractual clauses (GDPR Art. 46; KVKK Art. 9). Transfers to Google rely on the consent you give in the cookie banner, the EU–US Data Privacy Framework to which Google is certified, and Google's standard contractual clauses."
            : "The hosting provider may process server logs outside your country. Such transfers rely on standard contractual clauses (GDPR Art. 46; KVKK Art. 9).",
        },
        { type: "h2", text: `${n(7)}. Email` },
        {
          type: "p",
          text: "If you email us, your name, email address and the content of your message are used only to answer you and are deleted within one year after the conversation ends. Legal basis: legitimate interests in answering your request (GDPR Art. 6(1)(f); KVKK Art. 5(2)(f)).",
        },
        { type: "h2", text: `${n(8)}. Your rights` },
        { type: "p", text: "Under GDPR Articles 15–22 and KVKK Article 11 you have the right to:" },
        {
          type: "ul",
          items: [
            "Find out whether your personal data is processed and get a copy of it,",
            "Learn the purposes of processing and the recipients, including recipients abroad,",
            "Have inaccurate data corrected and, where the conditions are met, erased,",
            "Restrict processing and receive your data in a portable format,",
            "Withdraw consent at any time, and object to processing based on legitimate interests,",
            "Object to a decision against you that results solely from automated analysis,",
            "Claim compensation for damage caused by unlawful processing,",
            "Lodge a complaint with the supervisory authority in your EU country or with the Turkish Personal Data Protection Authority.",
          ],
        },
        {
          type: "p",
          text: `Send requests to ${contact}. We answer free of charge within 30 days.`,
        },
        { type: "h2", text: `${n(9)}. Children` },
        {
          type: "p",
          text: "The site is not aimed at children under 16 and does not knowingly process their personal data.",
        },
        { type: "h2", text: `${n(10)}. Changes` },
        {
          type: "p",
          text: "This policy is updated when the services used on the site change. The current date is shown at the top of the page.",
        },
      ],
    },

    cookies: {
      title: "Cookie policy",
      description: `${ctx.site} cookie policy: which cookies and local storage entries are used, why, and how to change your choice.`,
      dated: true,
      blocks: [
        {
          type: "p",
          text: "Cookies are small text files that websites store in your browser. Local storage keeps information in your browser in a similar way, but is not sent to the server automatically. This page explains how the site uses both.",
        },
        { type: "h2", text: "What we store" },
        { type: "table", head: ["Name", "Provider", "Purpose", "Duration", "Type"], rows: cookieRows },
        ...when(!anyGoogle, {
          type: "p",
          text: "The site currently uses no analytics or advertising cookies, so no cookie banner is shown.",
        }),
        ...when(
          anyGoogle,
          { type: "h2", text: "Consent and your choices" },
          {
            type: "p",
            text: 'On your first visit you see a cookie banner. You can choose "Accept all", "Reject" or "Choose preferences", and switch analytics and advertising cookies on or off separately. Rejecting is as easy as accepting and does not limit any feature of the site.',
          },
          { type: "p", text: consentSentence },
          {
            type: "p",
            text: 'You can change your decision at any time through the "Cookie preferences" link at the bottom of every page. Once you withdraw consent no new cookies are set; Google cookies set earlier can be deleted in your browser settings.',
          },
          ...when(advertising, {
            type: "p",
            text: "How Google uses data: [[https://policies.google.com/technologies/partner-sites|policies.google.com/technologies/partner-sites]].",
          }),
        ),
        { type: "h2", text: "Browser settings" },
        {
          type: "p",
          text: "Every browser lets you delete or block cookies and site data (usually under Settings › Privacy and security). If you delete the necessary entries, your theme resets and the cookie banner appears again.",
        },
        { type: "h2", text: "More information" },
        {
          type: "p",
          text: `The [[${ctx.paths.privacy}|privacy policy]] explains how personal data is processed. Questions: ${contact}.`,
        },
      ],
    },

    terms: {
      title: "Terms of use",
      description: `${ctx.site} terms of use: what the service covers, limits of liability, your files and intellectual property.`,
      dated: true,
      blocks: [
        {
          type: "p",
          text: `By using ${ctx.site} at ${ctx.url} you agree to these terms. If you do not agree, please do not use the site.`,
        },
        { type: "h2", text: "1. The service" },
        {
          type: "p",
          text: `${ctx.site} provides free statistics calculators, PDF editing and conversion tools, and informational guides. The service is provided "as is"; tools may be changed, added or removed without notice.`,
        },
        { type: "h2", text: "2. Accuracy of results" },
        {
          type: "p",
          text: "The calculation engine is tested against reference values, but it cannot be guaranteed to be free of errors. Results depend on the data you enter, the test you choose and whether its assumptions hold. Before you rely on a result in a thesis, paper, or a clinical or financial decision, it is your responsibility to verify it and to choose an appropriate method. The site is not a substitute for professional statistical advice.",
        },
        { type: "h2", text: "3. Your files" },
        {
          type: "ul",
          items: [
            "The PDF tools process your files in your browser; they are not uploaded to our server and we cannot see them.",
            "You must hold the necessary rights to the files you process. Unlawful use, such as removing protection from someone else's encrypted document without permission or copying copyrighted content without authorization, is prohibited.",
            "Tools marked as experimental (for example PDF to Word and OCR) may not give the same quality on every file. Always keep a backup of important documents.",
          ],
        },
        { type: "h2", text: "4. Acceptable use" },
        {
          type: "p",
          text: "You may not overload the site with automated tools, try to circumvent its security, artificially inflate ad impressions or clicks, or prevent others from using the service.",
        },
        { type: "h2", text: "5. Intellectual property" },
        {
          type: "p",
          text: `The site's design, text, guides and software belong to ${ctx.operator}. You may freely use the results, APA sentences and charts the tools produce in your own work. Short quotations from the guides are allowed with attribution; copying the texts in full without permission is not. Open-source libraries used on the site are subject to their own licenses.`,
        },
        { type: "h2", text: "6. Limitation of liability" },
        {
          type: "p",
          text: "To the extent permitted by applicable law, no liability is accepted for direct or indirect damage arising from the use of, or inability to use, the site, from incorrect results, or from loss of data or files. This limitation does not apply to intent or gross negligence, or where mandatory consumer law does not allow it.",
        },
        { type: "h2", text: "7. Links and ads" },
        {
          type: "p",
          text: "The site may contain links to third-party sites and advertisements. We are not responsible for their content or privacy practices.",
        },
        { type: "h2", text: "8. Privacy" },
        {
          type: "p",
          text: `Processing of personal data is governed by the [[${ctx.paths.privacy}|privacy policy]] and the [[${ctx.paths.cookies}|cookie policy]].`,
        },
        { type: "h2", text: "9. Changes and governing law" },
        {
          type: "p",
          text: "These terms may be updated; the current date is shown at the top of the page. They are governed by the laws of the Republic of Türkiye. Consumers keep any rights granted by the mandatory consumer protection rules of their country of residence.",
        },
        { type: "h2", text: "10. Contact" },
        { type: "p", text: `Questions: ${contact}.` },
      ],
    },
  };
}
