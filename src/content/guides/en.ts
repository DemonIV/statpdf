import type { GuideContentMap } from "./types";

export const enGuides: GuideContentMap = {
  "choosing-a-test": {
    title: "How to choose a statistical test",
    description:
      "A practical guide to choosing the right statistical test for your research question, with a decision table by variable type, number of groups, dependence and normality.",
    summary: "A decision table by variable type, groups and assumptions.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Choosing the wrong test is the most common analysis mistake and the hardest to spot. Four questions, answered in order, lead to the right one. You can answer the same questions step by step in the [[test-selector|test selection tool]].",
      },
      { type: "h2", text: "1. What do you want to do?" },
      {
        type: "ul",
        items: [
          "Compare groups: 'Do the treatment and control groups score differently?'",
          "Examine a relationship: 'Does achievement fall as anxiety rises?'",
          "Predict: 'How much do study time and attendance explain exam scores?'",
        ],
      },
      { type: "h2", text: "2. What type is your dependent variable?" },
      {
        type: "p",
        text: "Continuous variables (scale score, time, height) are analysed through means. Ordinal variables (a single Likert item, a ranking) call for rank-based tests. Categorical variables (yes/no, department, gender) are analysed through frequencies.",
      },
      { type: "h2", text: "3. How many groups, and are the measurements independent?" },
      {
        type: "p",
        text: "If each participant is in only one group, the measurements are independent. If the same people were measured more than once (pre-test and post-test), the measurements are dependent and need a different family of tests.",
      },
      { type: "h2", text: "4. Do the parametric assumptions hold?" },
      {
        type: "p",
        text: "Parametric tests expect roughly normal data in each group. Check this with a [[normality-test|normality test]]. If the assumption fails and the sample is small, use the counterpart in the right-hand column.",
      },
      {
        type: "table",
        head: ["Situation", "Parametric test", "Nonparametric counterpart"],
        rows: [
          ["One group against a known value", "[[one-sample-t-test|One-sample t-test]]", "Wilcoxon signed-rank"],
          ["Two independent groups", "[[independent-t-test|Independent samples t-test]]", "[[mann-whitney-u|Mann-Whitney U]]"],
          ["Two dependent measurements", "[[paired-t-test|Paired t-test]]", "[[wilcoxon-signed-rank|Wilcoxon signed-rank]]"],
          ["Three or more independent groups", "[[one-way-anova|One-way ANOVA]]", "[[kruskal-wallis|Kruskal-Wallis]]"],
          ["Three or more dependent measurements", "[[repeated-measures-anova|Repeated measures ANOVA]]", "[[friedman|Friedman]]"],
          ["Joint effect of two factors", "[[two-way-anova|Two-way ANOVA]]", "—"],
          ["Relationship between two continuous variables", "[[correlation|Pearson correlation]]", "Spearman correlation"],
          ["Relationship between two categorical variables", "—", "[[chi-square-independence|Chi-square test of independence]]"],
          ["Predicting a continuous outcome", "[[multiple-regression|Linear regression]]", "—"],
          ["Predicting a binary outcome", "[[logistic-regression|Logistic regression]]", "—"],
        ],
      },
      { type: "h2", text: "Common mistakes" },
      {
        type: "ul",
        items: [
          "Comparing three groups with pairwise t-tests: it inflates the Type I error rate; use ANOVA with post hoc comparisons.",
          "Analysing pre-test and post-test data with an independent groups test: the measurements are dependent and need a paired test.",
          "Testing normality on the pooled data: the assumption is normality within each group.",
          "Reporting only the p-value: every test should come with an [[effect-size|effect size]].",
        ],
      },
    ],
  },

  "p-value": {
    title: "What is a p-value and how do you interpret it?",
    description:
      "What a p-value means, where the .05 threshold comes from, the most common misreadings, and why effect sizes and confidence intervals belong next to it.",
    summary: "What a p-value means, the .05 threshold and common misreadings.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "A p-value is the probability of seeing a result as extreme as yours, or more so, if the null hypothesis were true. A small p-value shows that the data is hard to reconcile with the null hypothesis.",
      },
      { type: "h2", text: "An example" },
      {
        type: "p",
        text: "You compared two teaching methods and found t(48) = 2.31, p = .025. This means that if the two methods truly did not differ, you would observe a difference this large or larger by chance alone only 2.5% of the time. Because that is below the .05 level you set in advance, you reject the null hypothesis.",
      },
      { type: "h2", text: "What a p-value is not" },
      {
        type: "ul",
        items: [
          "It is not the probability that the null hypothesis is true. p = .03 does not mean 'a 3% chance the hypothesis is right'.",
          "It does not show the size of the effect. In very large samples trivial differences give p < .001.",
          "It is not the probability that the result will replicate.",
          "p > .05 does not mean 'no difference'; it means there was not enough evidence to show one.",
        ],
      },
      { type: "h2", text: "Where does .05 come from?" },
      {
        type: "p",
        text: "The .05 threshold is not a law of nature but a convention proposed by Ronald Fisher that stuck. The significance level (alpha) is set before data collection and expresses the risk of finding a difference when there is none (a Type I error). Fields where a false positive is costly, such as medicine, often use .01.",
      },
      { type: "h2", text: "What to report alongside the p-value" },
      {
        type: "ul",
        items: [
          "Effect size: how large the difference or relationship is (Cohen's d, eta squared, r). The [[effect-size|effect size calculator]] converts between them.",
          "Confidence interval: how precise the estimate is. See the [[confidence-interval|confidence interval calculator]].",
          "The exact p-value: write 'p = .032' rather than 'p < .05'; use 'p < .001' only for very small values.",
        ],
      },
      {
        type: "p",
        text: "If all you have is a test statistic, the [[p-value|p-value calculator]] gives the p-value from a t, z, F or chi-square value.",
      },
    ],
  },

  "apa-reporting": {
    title: "Reporting statistics in APA 7 style",
    description:
      "How to report t-tests, ANOVA, chi-square, correlation and regression results in APA 7 style, with model sentences and the rules for decimals and p-values.",
    summary: "Model sentences for t-tests, ANOVA, chi-square, correlation and regression.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "For every test, APA 7 asks for the test statistic, the degrees of freedom, the exact p-value and an effect size together. Each calculator on StatPDF writes this sentence from your data; the patterns below show how it is built.",
      },
      { type: "h2", text: "General rules" },
      {
        type: "ul",
        items: [
          "Statistical symbols are italic: t, F, p, r, M, SD, N. Greek letters (χ², η², α, β) are not.",
          "Test statistics (t, F, χ²) take two decimals; p-values take two or three.",
          "Give the exact p-value (p = .032). Write p < .001 only below .001; never p = .000.",
          "Drop the leading zero for values that cannot exceed 1 (p, r, α, η²); keep it for those that can (M, SD, d, t).",
          "Report means and standard deviations for every group you compare.",
        ],
      },
      { type: "h2", text: "t-tests" },
      {
        type: "example",
        text: "The treatment group (M = 78.40, SD = 9.12) scored significantly higher than the control group (M = 71.25, SD = 10.48), t(58) = 2.82, p = .007, d = 0.73.",
      },
      {
        type: "p",
        text: "When variances are unequal, report the Welch-corrected degrees of freedom with a decimal: t(46.3) = 2.74. To calculate: [[independent-t-test|independent samples t-test]], [[paired-t-test|paired t-test]].",
      },
      { type: "h2", text: "ANOVA" },
      {
        type: "example",
        text: "Teaching method had a significant effect on achievement, F(2, 87) = 5.94, p = .004, η² = .12. Tukey's HSD showed that the project-based group (M = 81.3) scored significantly higher than the lecture group (M = 72.6), p = .003.",
      },
      {
        type: "p",
        text: "The two degrees of freedom go in parentheses separated by a comma: between groups first, then within groups. The [[one-way-anova|one-way ANOVA]] tool reports the post hoc comparisons too.",
      },
      { type: "h2", text: "Chi-square" },
      {
        type: "example",
        text: "There was a significant association between gender and preferred department, χ²(2, N = 180) = 9.47, p = .009, Cramér's V = .23.",
      },
      { type: "h2", text: "Correlation" },
      {
        type: "example",
        text: "Test anxiety and academic achievement were moderately and negatively correlated, r(118) = −.42, p < .001.",
      },
      {
        type: "p",
        text: "The value in parentheses is the degrees of freedom (n − 2). The [[correlation|correlation calculator]] also gives the confidence interval.",
      },
      { type: "h2", text: "Regression" },
      {
        type: "example",
        text: "The model was significant and explained 31% of the variance in achievement, R² = .31, F(3, 146) = 21.87, p < .001. Study time significantly predicted achievement, β = .38, t(146) = 5.12, p < .001.",
      },
      { type: "h2", text: "Nonparametric tests" },
      {
        type: "example",
        text: "A Mann-Whitney U test showed a significant difference between the two groups, U = 284.50, z = −2.61, p = .009, r = .34.",
      },
      {
        type: "p",
        text: "For these tests report medians and mean ranks rather than means. See [[mann-whitney-u|Mann-Whitney U]] and [[kruskal-wallis|Kruskal-Wallis]].",
      },
    ],
  },

  normality: {
    title: "How to check the normality assumption",
    description:
      "Three ways to check normality: the Shapiro-Wilk and Kolmogorov-Smirnov tests, skewness and kurtosis, and plots. And what to do when the assumption fails.",
    summary: "A three-way check with tests, skewness and kurtosis, and plots.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Parametric tests such as the t-test, ANOVA and Pearson correlation assume that the data, or the residuals, are roughly normal. Do not judge this from one number; weigh three sources together. The [[normality-test|normality test tool]] shows all three on one screen.",
      },
      { type: "h2", text: "1. Normality tests" },
      {
        type: "ul",
        items: [
          "Shapiro-Wilk: the most powerful test for small and medium samples. It should be the first choice for n < 50.",
          "Kolmogorov-Smirnov with the Lilliefors correction: used for large samples; SPSS prints both tests together.",
        ],
      },
      {
        type: "p",
        text: "In both tests the null hypothesis is 'the data is normal'. If p > .05, normality is not rejected. A caution: as the sample grows the tests become very sensitive and flag trivial departures, while in small samples they can miss real ones.",
      },
      { type: "h2", text: "2. Skewness and kurtosis" },
      {
        type: "p",
        text: "Both are near zero for a normal distribution. A common rule in the social sciences accepts values within ±1.5 (Tabachnick & Fidell) or ±2 (George & Mallery). You can get them from the [[descriptive-statistics|descriptive statistics]] tool.",
      },
      { type: "h2", text: "3. Plots" },
      {
        type: "ul",
        items: [
          "Histogram: close to bell-shaped, single-peaked and symmetric.",
          "Q-Q plot: the points should lie along the diagonal. Departures at the ends point to tail problems; an S shape points to skewness.",
          "Box plot: shows outliers and symmetry.",
        ],
      },
      { type: "h2", text: "How to decide" },
      {
        type: "table",
        head: ["Sample", "Recommendation"],
        rows: [
          ["n < 30", "Rely on Shapiro-Wilk and the Q-Q plot. If normality fails, use a nonparametric test."],
          ["30 ≤ n ≤ 200", "Weigh the test result together with skewness, kurtosis and the plots."],
          ["n > 200", "The tests are oversensitive; go by skewness, kurtosis and the plots. By the central limit theorem, tests based on means are robust."],
        ],
      },
      { type: "h2", text: "When the assumption fails" },
      {
        type: "ul",
        items: [
          "Use the nonparametric counterpart: [[mann-whitney-u|Mann-Whitney U]], [[wilcoxon-signed-rank|Wilcoxon]], [[kruskal-wallis|Kruskal-Wallis]], [[friedman|Friedman]], Spearman correlation.",
          "Transform the data: a log or square-root transformation can bring right-skewed data closer to normal.",
          "Examine the outliers: correct data entry errors; if a value is genuine, report the analysis with and without it.",
        ],
      },
      {
        type: "p",
        text: "Test normality for each group separately. In regression, check the residuals rather than the dependent variable.",
      },
    ],
  },

  "sample-size": {
    title: "Sample size and power analysis: how many participants do you need?",
    description:
      "Cochran's formula for surveys and power analysis for hypothesis tests: the steps for setting a sample size from effect size, alpha and power.",
    summary: "Cochran for surveys, power analysis for hypothesis tests.",
    minutes: 6,
    blocks: [
      {
        type: "p",
        text: "The answer to 'how many people do I need?' depends on the purpose of the study. To estimate a proportion or a mean, use formulas based on the margin of error; to test a difference between groups or a relationship, use power analysis. They answer different questions.",
      },
      { type: "h2", text: "Surveys: Cochran's formula" },
      {
        type: "p",
        text: "If the goal is to estimate a population proportion (a satisfaction rate, for example) within a margin of error, you need three things: the confidence level (usually 95%), the acceptable margin of error (usually 5%) and the expected proportion (0.50 when unknown).",
      },
      { type: "example", text: "n₀ = z² · p(1 − p) / e² = 1.96² · 0.25 / 0.05² ≈ 385" },
      {
        type: "p",
        text: "For a small population the finite population correction applies: for a population of 2,000 the required sample drops to 323. The [[sample-size|sample size calculator]] shows the Cochran and Yamane results together and accounts for the response rate.",
      },
      { type: "h2", text: "Hypothesis tests: power analysis" },
      {
        type: "p",
        text: "In studies that test a difference or a relationship, four values fix the sample size. Know three and the fourth follows:",
      },
      {
        type: "ul",
        items: [
          "Effect size: how large a difference or relationship you want to detect (d, f, r).",
          "Significance level (alpha): usually .05.",
          "Power (1 − beta): the probability of finding a real effect; usually .80.",
          "Sample size.",
        ],
      },
      { type: "h2", text: "Where does the effect size come from?" },
      {
        type: "ol",
        items: [
          "From earlier studies or meta-analyses on the same topic. If a paper does not report it, compute it from the means and standard deviations with the [[effect-size|effect size calculator]].",
          "From your pilot study.",
          "Failing both, from the smallest effect that would matter in your field. As a last resort use Cohen's 'medium' value and say so in your method section.",
        ],
      },
      { type: "h2", text: "Frequently used values" },
      {
        type: "table",
        head: ["Test", "Medium effect", "Required sample (α = .05, power = .80)"],
        rows: [
          ["Independent samples t-test", "d = 0.50", "64 per group, 128 in total"],
          ["Paired t-test", "dz = 0.50", "34 pairs"],
          ["One-way ANOVA (3 groups)", "f = 0.25", "159 in total"],
          ["Correlation", "r = .30", "About 85"],
          ["Chi-square (df = 1)", "w = 0.30", "88"],
        ],
      },
      {
        type: "p",
        text: "Use the [[power-analysis|power analysis tool]] for your own values. Adding 10–20% to the result to allow for attrition is good practice.",
      },
      { type: "h2", text: "A reporting example" },
      {
        type: "example",
        text: "Sample size was determined by an a priori power analysis. For a medium effect size (d = 0.50), α = .05 and power of .80, an independent samples t-test requires at least 64 participants per group.",
      },
    ],
  },

  "thesis-pdf": {
    title: "Preparing a thesis PDF for submission: merging, page numbers, file size",
    description:
      "A step-by-step guide to getting your thesis ready as a single PDF: merging chapters, page numbers, reducing file size, metadata and final checks.",
    summary: "Merging chapters, numbering, file size and final checks.",
    minutes: 5,
    blocks: [
      {
        type: "p",
        text: "Graduate schools and thesis repositories ask for the thesis as one PDF file that meets certain technical conditions. These differ between institutions, so read the current guidelines of your school and of the repository first. The steps below cover the requirements that come up most often.",
      },
      { type: "h2", text: "1. Gather the parts into one file" },
      {
        type: "p",
        text: "If the cover, approval page, abstract, main text and appendices are separate files, combine them in the right order with [[merge-pdf|Merge PDF]]. If the order is wrong or a blank page slipped in, fix it by dragging pages in [[organize-pdf|Organize PDF pages]].",
      },
      { type: "h2", text: "2. Make sure the text is selectable" },
      {
        type: "p",
        text: "Export the thesis from your word processor with 'Save as PDF'; do not print and scan it. Text in scanned pages cannot be searched, and repositories usually reject that. If some pages must be scanned, such as a signed approval page, scan only those and insert them.",
      },
      { type: "h2", text: "3. Check the page numbers" },
      {
        type: "p",
        text: "Numbering can break when you merge separate files. With [[page-numbers|Add page numbers]] you can start numbering on the page and at the number you want, and use Roman numerals for the front matter.",
      },
      { type: "h2", text: "4. Bring the file under the size limit" },
      {
        type: "p",
        text: "Most systems have an upload limit. High-resolution images and scanned pages are what make a file large. Try the light (lossless) option of [[compress-pdf|Compress PDF]] first; the text stays selectable. If that is not enough, downsizing the images in your word processor and exporting again gives a better result than strong compression, which turns every page into an image.",
      },
      { type: "h2", text: "5. Check metadata and protection" },
      {
        type: "ul",
        items: [
          "Fill in the title and author with [[pdf-metadata|Edit PDF metadata]]; repositories and Google Scholar use this information.",
          "The file should not be encrypted or restricted. If it is, use [[unlock-pdf|Unlock PDF]].",
          "If the guidelines say personal data such as signatures or ID numbers must not appear in the file, remove those pages or use an unsigned version.",
        ],
      },
      { type: "h2", text: "Final checklist" },
      {
        type: "ol",
        items: [
          "The file is in one piece and the page order is right.",
          "Page numbers in the table of contents match the actual pages.",
          "Text can be selected and searched with Ctrl+F.",
          "Figures and tables are legible and special characters display correctly.",
          "The file is under the size limit and named as the guidelines require.",
          "The file opens without a password.",
        ],
      },
      {
        type: "p",
        text: "All of these steps run in your browser; your thesis is not uploaded to any server before it is published.",
      },
    ],
  },
};
