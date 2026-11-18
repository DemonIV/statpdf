import type { ToolContentMap } from "../types";

// Measurement, sampling and power; probability and tables; choosing a test.

export const enStatsC: ToolContentMap = {
  "cronbach-alpha": {
    name: "Cronbach's alpha calculator",
    title: "Cronbach's Alpha Calculator: Scale Reliability Analysis",
    description:
      "Calculate the internal consistency of your scale. Cronbach's alpha, standardized alpha, item-total correlations and an alpha-if-item-deleted table.",
    summary: "α, item-total, α if item deleted",
    intro:
      "Shows how consistently the items of a survey or scale measure the same construct. It returns every item statistic found in the SPSS reliability output.",
    howTo: [
      "Copy the data from Excel with one respondent per row and one item per column, then paste it. A header row is used for the item names.",
      "Reverse-code negatively worded items before pasting.",
      "Review alpha and the item-total table.",
      "Reconsider items whose corrected item-total correlation is below .30 or whose removal clearly raises alpha.",
    ],
    sections: [
      {
        heading: "Interpreting alpha",
        bullets: [
          ".90 and above: excellent (very high values can mean redundant items).",
          ".80 – .89: good.",
          ".70 – .79: acceptable.",
          ".60 – .69: questionable; tolerated in exploratory work.",
          "Below .60: poor.",
        ],
        formula: "α = (k / (k − 1)) · (1 − Σs²ᵢ / s²_total)",
      },
      {
        heading: "Item statistics",
        paragraphs: [
          "The corrected item-total correlation is the item's correlation with the sum of the remaining items; below .30 suggests the item does not fit the scale. The 'alpha if item deleted' column shows what reliability would be without that item.",
          "Alpha depends on the number of items: it tends to be low for short scales and high for long ones. For multidimensional scales, compute alpha for each subscale separately.",
        ],
      },
    ],
    faq: [
      {
        q: "Why is my alpha negative?",
        a: "Usually items that should be reverse-coded were not, or the items measure different constructs. Check items with a negative item-total correlation.",
      },
      {
        q: "What happens to respondents with missing answers?",
        a: "Rows with any empty item are left out (listwise deletion), and the number of removed rows is reported.",
      },
      {
        q: "Can alpha be used for a two-item scale?",
        a: "It can be computed, but the Spearman-Brown coefficient is more appropriate for two items; the tool reports it along with split-half reliability.",
      },
    ],
    keywords: ["reliability", "internal consistency", "scale", "questionnaire", "alpha"],
  },

  "cohen-kappa": {
    name: "Cohen's kappa calculator",
    title: "Cohen's Kappa Calculator: Inter-Rater Agreement",
    description:
      "Measure agreement between two raters on categorical judgments, corrected for chance. Kappa, standard error, confidence interval and percent agreement.",
    summary: "κ, 95% CI, percent agreement",
    intro:
      "Measures how far two coders, or two measurements, place the same units in the same categories, after removing agreement expected by chance. Used in qualitative coding and diagnostic agreement studies.",
    howTo: [
      "Choose the number of categories and fill in the agreement table: rows are the first rater, columns the second.",
      "Cells on the diagonal are the units both raters judged the same.",
      "Read kappa, its confidence interval and the observed percent agreement.",
    ],
    sections: [
      {
        heading: "Interpreting kappa",
        bullets: [
          "Below .20: slight agreement.",
          ".21 – .40: fair.",
          ".41 – .60: moderate.",
          ".61 – .80: substantial.",
          ".81 – 1.00: almost perfect (Landis & Koch, 1977).",
        ],
        formula: "κ = (P_o − P_e) / (1 − P_e)",
      },
      {
        heading: "Why percent agreement is not enough",
        paragraphs: [
          "Two raters deciding at random still agree some of the time. Kappa subtracts chance agreement (P_e) from observed agreement (P_o). When one category dominates, kappa can be low despite high percent agreement.",
        ],
      },
    ],
    faq: [
      {
        q: "What should I use for ordered categories?",
        a: "Weighted kappa suits ordered categories (mild, moderate, severe); the tool also computes linearly weighted kappa.",
      },
      {
        q: "What if there are more than two raters?",
        a: "Cohen's kappa is for two raters. Three or more call for Fleiss' kappa or the intraclass correlation coefficient.",
      },
    ],
    keywords: ["kappa", "coder reliability", "rater agreement", "inter rater"],
  },

  "sample-size": {
    name: "Sample size calculator",
    title: "Sample Size Calculator: Cochran and Yamane Formulas",
    description:
      "Calculate the sample size needed for surveys. Cochran's and Yamane's formulas from population size, confidence level and margin of error.",
    summary: "Population, confidence, margin → n",
    intro:
      "Calculates how many people you need to reach to represent a population with a given margin of error and confidence level. Separate formulas cover estimating a proportion and a mean.",
    howTo: [
      "Enter the population size (leave it empty if unknown or very large).",
      "Choose the confidence level (usually 95%) and the acceptable margin of error (usually 5%).",
      "Enter the expected proportion; if unknown, use 0.50, which gives the largest sample.",
      "Read the required sample size and the number of people to contact given your response rate.",
    ],
    sections: [
      {
        heading: "Formulas",
        formula: "n₀ = z² · p(1 − p) / e²      n = n₀ / (1 + (n₀ − 1) / N)",
        paragraphs: [
          "Cochran's formula first finds n₀ for an infinite population, then applies the finite population correction. Yamane's formula (n = N / (1 + N·e²)) is its simplified form for 95% confidence and p = 0.50; the tool shows both results.",
        ],
      },
      {
        heading: "What this calculation does not cover",
        paragraphs: [
          "These formulas are for estimating a proportion or a mean (descriptive surveys). If you will test a difference between groups or a relationship, determine the sample size with an effect-size-based power analysis.",
        ],
        bullets: [
          "The required sample levels off as the population grows: at most 385 for 95% confidence and a 5% margin.",
          "Halving the margin of error roughly quadruples the sample.",
          "For complex designs such as cluster sampling, multiply the result by the design effect.",
        ],
      },
    ],
    faq: [
      {
        q: "I do not know the population size. What now?",
        a: "Leave the field empty. Above 100,000 the finite population correction has almost no effect.",
      },
      {
        q: "Why p = 0.50?",
        a: "The product p(1 − p) peaks at 0.50, so it is the most conservative assumption and gives the largest sample. If earlier studies give you a proportion, enter it and you may need fewer people.",
      },
      {
        q: "Why does it ask for the response rate?",
        a: "Not everyone you contact answers. The calculated n is the number of usable responses; the tool divides it by the expected response rate to show how many people to contact.",
      },
    ],
    keywords: ["sample", "population", "cochran", "yamane", "margin of error", "how many respondents"],
  },

  "power-analysis": {
    name: "Power analysis",
    title: "Power Analysis and Sample Size Calculator (t-Test, ANOVA, Correlation)",
    description:
      "A priori sample size and post hoc power for t-tests, ANOVA, correlation, chi-square and regression, with a power curve from effect size, alpha and power.",
    summary: "Effect size, α, power → N",
    intro:
      "Calculates how many participants your planned test needs to detect an effect of the size you expect, or the power of the sample you have. It uses the same noncentral distributions as G*Power.",
    howTo: [
      "Choose the test: independent or paired t-test, one-way ANOVA, correlation, chi-square or multiple regression.",
      "Choose what to calculate: required sample (a priori) or achieved power (post hoc).",
      "Enter the effect size, the significance level (α) and the target power (usually .80).",
      "Read the required sample size and the power curve.",
    ],
    sections: [
      {
        heading: "Effect size benchmarks (Cohen, 1988)",
        bullets: [
          "d for t-tests: 0.20 small, 0.50 medium, 0.80 large.",
          "f for ANOVA: 0.10 small, 0.25 medium, 0.40 large.",
          "r for correlation: .10 small, .30 medium, .50 large.",
          "w for chi-square: 0.10 small, 0.30 medium, 0.50 large.",
          "f² for regression: 0.02 small, 0.15 medium, 0.35 large.",
        ],
      },
      {
        heading: "What power is",
        paragraphs: [
          "Statistical power is the probability of finding a real effect significant (1 − β). Power of .80 means catching a true effect in four studies out of five. Power rises with sample size, effect size and alpha.",
          "Take the effect size from earlier studies or pilot data when you can. With no information, use the typical value in your field (often a medium effect) and say so in your method section.",
        ],
      },
    ],
    faq: [
      {
        q: "Should I run a post hoc power analysis?",
        a: "Post hoc power computed from the observed effect size is a restatement of the p-value and adds no information. To interpret non-significant results, prefer confidence intervals and a sensitivity analysis; do the power analysis before collecting data.",
      },
      {
        q: "Does it match G*Power?",
        a: "t-tests, ANOVA, chi-square and regression use the noncentral t, F and chi-square distributions and agree with G*Power. Correlation uses the Fisher z approximation, so the result can differ by a participant or two.",
      },
    ],
    keywords: ["power", "gpower", "a priori", "sample size", "effect size"],
  },

  "effect-size": {
    name: "Effect size calculator",
    title: "Effect Size Calculator: Cohen's d, Hedges' g, Eta Squared, r",
    description:
      "Calculate Cohen's d, Hedges' g, eta squared, r and the odds ratio from means or test statistics, and convert between them.",
    summary: "d, g, η², r, conversions",
    intro:
      "Computes effect sizes from the means, standard deviations or test statistics reported in papers, and converts between measures. Useful when preparing a meta-analysis or a power analysis.",
    howTo: [
      "Choose the tab that matches what you have: two groups' means and standard deviations, a t value, an F value, or another effect size.",
      "Enter the values.",
      "Read the equivalent Cohen's d, Hedges' g, r, eta squared and odds ratio, with a verbal interpretation.",
    ],
    sections: [
      {
        heading: "Which measure when",
        bullets: [
          "Cohen's d: the difference between two means in standard deviation units.",
          "Hedges' g: d corrected for small-sample bias; preferred in meta-analyses.",
          "Eta squared (η²) and partial eta squared: variance explained in ANOVA.",
          "r: a correlation-type effect size that puts different tests on a common scale.",
        ],
        formula: "d = (x̄₁ − x̄₂) / s_pooled      g = d · (1 − 3 / (4·df − 1))",
      },
      {
        heading: "Benchmarks",
        paragraphs: [
          "Cohen's benchmarks (0.2 – 0.5 – 0.8 for d; .01 – .06 – .14 for η²; .1 – .3 – .5 for r) are general guidance. Where possible, judge an effect against typical effect sizes in your own field.",
        ],
      },
    ],
    faq: [
      {
        q: "Why report an effect size as well as a p-value?",
        a: "The p-value depends on sample size: with a large sample trivial differences become significant. The effect size shows how large the difference or relationship is. APA 7 asks for it with every test.",
      },
      {
        q: "How do I get d from a t value?",
        a: "For independent groups d = t · √(1/n₁ + 1/n₂). With equal group sizes d ≈ 2t / √df.",
      },
    ],
    keywords: ["cohen d", "hedges g", "eta squared", "effect", "meta analysis"],
  },

  "confidence-interval": {
    name: "Confidence interval calculator",
    title: "Confidence Interval Calculator: Mean, Proportion and Difference",
    description:
      "Calculate confidence intervals for a mean, a proportion, the difference between two means or two proportions, and a correlation, at 90%, 95% and 99%.",
    summary: "CI for mean, proportion, difference, r",
    intro:
      "Calculates the range that covers the true population value, and with what confidence, from your sample estimate. Summary statistics are all you need to enter.",
    howTo: [
      "Choose what to estimate: a mean, a proportion, the difference between two means or two proportions, or a correlation.",
      "Enter the summary values (mean, standard deviation, n or number of events) and the confidence level.",
      "Read the lower and upper limits and the margin of error.",
    ],
    sections: [
      {
        heading: "Methods used",
        bullets: [
          "Mean: the t distribution (the standard method when the population standard deviation is unknown).",
          "Proportion: the Wilson interval, with the classic Wald interval shown for comparison.",
          "Difference between two means: Welch's method (no equal-variance assumption).",
          "Correlation: Fisher's z transformation.",
        ],
        formula: "x̄ ± t(α/2, n−1) · s / √n",
      },
      {
        heading: "The right interpretation",
        paragraphs: [
          "A 95% confidence interval means that if many samples were drawn the same way, 95% of the intervals would cover the true value. 'The true value is in this interval with 95% probability' is a common but technically incorrect reading.",
          "If the interval for a difference between two means excludes zero, the difference is significant at that confidence level.",
        ],
      },
    ],
    faq: [
      {
        q: "z or t?",
        a: "Use the t distribution whenever the population standard deviation is unknown, which is almost always. The two distributions converge as the sample grows.",
      },
      {
        q: "How can I narrow the interval?",
        a: "Increase the sample or lower the confidence level. Interval width is inversely proportional to the square root of the sample size.",
      },
    ],
    keywords: ["confidence interval", "margin of error", "lower bound", "upper bound"],
  },

  "distribution-calculator": {
    name: "Probability distribution calculator",
    title: "Probability Distribution Calculator: Normal, t, Chi-Square, F, Binomial, Poisson",
    description:
      "Calculate probabilities and quantiles for the normal, t, chi-square, F, binomial, Poisson and other distributions, with a shaded plot for P(X ≤ x), P(X ≥ x) and intervals.",
    summary: "P(X ≤ x), quantiles, shaded area",
    intro:
      "Computes cumulative probabilities and inverse (quantile) values for twelve distributions and shades the requested region on the density curve.",
    howTo: [
      "Choose the distribution and enter its parameters (mean and standard deviation for the normal, for example).",
      "Choose the kind of probability: below a value, above it, or between two values.",
      "Enter the value; the probability and the shaded plot update instantly.",
      "To go the other way, enter a probability and read the corresponding value.",
    ],
    sections: [
      {
        heading: "Supported distributions",
        bullets: [
          "Continuous: normal, Student's t, chi-square, F, exponential, uniform, gamma, beta, log-normal.",
          "Discrete: binomial, Poisson, geometric.",
          "The mean, variance and standard deviation are shown for each distribution.",
        ],
      },
      {
        heading: "Example questions",
        bullets: [
          "On a test with mean 100 and standard deviation 15, what is the probability of scoring above 130?",
          "With 20 trials and success probability 0.3, what is the probability of at most 4 successes?",
          "A call center receives 3 calls an hour on average. What is the probability of 5 or more calls?",
        ],
      },
    ],
    faq: [
      {
        q: "Do 'at most' and 'less than' differ for discrete distributions?",
        a: "Yes. For discrete distributions such as the binomial and Poisson, P(X ≤ 4) and P(X < 4) differ; the tool shows both, plus P(X = 4).",
      },
      {
        q: "How precise are the results?",
        a: "Cumulative distributions are computed with the incomplete gamma and beta functions; results agree with R to at least 10 significant digits.",
      },
    ],
    keywords: ["normal distribution", "binomial", "poisson", "probability", "density", "cumulative"],
  },

  "p-value": {
    name: "P-value calculator",
    title: "P-Value Calculator: From z, t, Chi-Square, F and r",
    description:
      "Calculate the p-value from a test statistic, or the critical value from a significance level. One- and two-tailed results for z, t, chi-square, F and correlation.",
    summary: "z, t, χ², F → p and critical value",
    intro:
      "Finds the p-value of a test statistic you computed by hand or saw in a paper and, in reverse, the critical value for a given alpha. The rejection region is drawn on the curve.",
    howTo: [
      "Choose the distribution: z, t, chi-square, F or correlation (r).",
      "Enter the test statistic and, where needed, the degrees of freedom.",
      "Choose a one- or two-tailed test; the p-value and plot update.",
      "In the critical value tab, enter alpha to find the table value.",
    ],
    sections: [
      {
        heading: "What a p-value tells you",
        paragraphs: [
          "It is the probability of a test statistic as extreme as the one observed, or more so, when the null hypothesis is true. If p is below the significance level set in advance (usually .05), the null hypothesis is rejected.",
          "A p-value is not the probability that the null hypothesis is true, and it says nothing about the size of the effect.",
        ],
      },
      {
        heading: "One-tailed and two-tailed",
        paragraphs: [
          "A two-tailed p-value adds the areas in both tails. For symmetric distributions such as t and z, the one-tailed p is half the two-tailed p. Chi-square and F tests are evaluated in the right tail by nature.",
        ],
      },
    ],
    faq: [
      {
        q: "How do I report p = .000?",
        a: "A p-value is never exactly zero. APA 7 writes it as p < .001; otherwise give the exact value to three decimals (p = .032).",
      },
      {
        q: "How is the p-value of a correlation found?",
        a: "r is converted to a t distribution with n − 2 degrees of freedom: t = r · √(n − 2) / √(1 − r²).",
      },
    ],
    keywords: ["p value", "significance", "critical value", "sig"],
  },

  "z-table": {
    name: "Z table",
    title: "Z Table (Standard Normal Distribution Table) and Calculator",
    description:
      "Standard normal distribution table: cumulative probabilities for z values, with negative and positive z tables and an instant calculator.",
    summary: "Standard normal probabilities",
    intro:
      "Gives the cumulative probabilities of the standard normal distribution for z from 0.00 to 3.49. Instead of searching the table you can type z into the calculator above it.",
    howTo: [
      "Find your z value up to the first decimal in the rows (1.9, for example).",
      "Find the second decimal in the columns (0.06).",
      "The value where they meet is P(Z ≤ 1.96) = 0.9750.",
      "For the upper tail subtract it from 1; for a two-tailed p, double the upper tail.",
    ],
    sections: [
      {
        heading: "How to read the table",
        paragraphs: [
          "Each entry is the area under the standard normal curve to the left of z. Negative z values follow by symmetry: P(Z ≤ −z) = 1 − P(Z ≤ z).",
        ],
        bullets: [
          "z = 1.645 → one-tailed 5% critical value.",
          "z = 1.96 → two-tailed 5% critical value.",
          "z = 2.576 → two-tailed 1% critical value.",
        ],
      },
    ],
    faq: [
      {
        q: "What about a z value that is not in the table?",
        a: "Type it into the calculator at the top of the page to any precision; the probability is computed directly.",
      },
      {
        q: "When is the z table used?",
        a: "When the population standard deviation is known or the sample is large (proportion tests, for example). If the standard deviation is estimated from the sample, use the t table.",
      },
    ],
    keywords: ["z table", "normal table", "standard normal"],
  },

  "t-table": {
    name: "T table",
    title: "T Table (Student's t Distribution Critical Values)",
    description:
      "Critical values of Student's t distribution: degrees of freedom 1–120 and infinity, one- and two-tailed significance levels, with an instant critical value calculator.",
    summary: "t critical values, df 1–∞",
    intro:
      "Gives the critical values of the t distribution by degrees of freedom and significance level. If your computed t exceeds the table value, the result is significant.",
    howTo: [
      "Find your degrees of freedom (df) in the rows.",
      "Choose the significance level column for a one- or two-tailed test.",
      "If the computed |t| exceeds the critical value, reject the null hypothesis.",
    ],
    sections: [
      {
        heading: "Finding the degrees of freedom",
        bullets: [
          "One-sample and paired t-test: df = n − 1.",
          "Independent samples t-test: df = n₁ + n₂ − 2.",
          "Correlation: df = n − 2.",
          "Regression coefficient: df = n − k − 1 (k: number of predictors).",
        ],
      },
    ],
    faq: [
      {
        q: "What if my degrees of freedom are not in the table?",
        a: "Type them into the calculator above; the critical value is computed exactly. When using a printed table, taking the next lower df is the conservative choice.",
      },
      {
        q: "What does the infinity row show?",
        a: "As df grows the t distribution approaches the normal; the infinity row equals the z critical values (1.96, for example).",
      },
    ],
    keywords: ["t table", "student t", "critical value", "degrees of freedom"],
  },

  "chi-square-table": {
    name: "Chi-square table",
    title: "Chi-Square Table (χ² Distribution Critical Values)",
    description:
      "Critical values of the chi-square distribution for degrees of freedom 1–100 at the .10, .05, .025, .01 and .001 significance levels, with a calculator.",
    summary: "χ² critical values, df 1–100",
    intro:
      "Gives the right-tail critical values of the chi-square distribution by degrees of freedom and significance level.",
    howTo: [
      "Find your degrees of freedom in the rows.",
      "Choose the significance level column (usually .05).",
      "If the computed chi-square exceeds the critical value, the result is significant.",
    ],
    sections: [
      {
        heading: "Finding the degrees of freedom",
        bullets: [
          "Test of independence: df = (rows − 1) × (columns − 1).",
          "Goodness of fit: df = number of categories − 1.",
          "Kruskal-Wallis and Friedman: df = number of groups or measurements − 1.",
        ],
        paragraphs: [
          "For a 2×2 table df = 1 and the .05 critical value is 3.841; for a 3×4 table df = 6 and the critical value is 12.592.",
        ],
      },
    ],
    faq: [
      {
        q: "Why is the chi-square test one-tailed?",
        a: "The chi-square statistic is built from squared differences between observed and expected counts, so it grows whatever the direction of the difference. Only the right tail is examined.",
      },
    ],
    keywords: ["chi square table", "chi squared table", "critical value"],
  },

  "f-table": {
    name: "F table",
    title: "F Table (F Distribution Critical Values)",
    description:
      "Critical values of the F distribution by numerator and denominator degrees of freedom at the .05 and .01 levels, with a calculator for ANOVA and regression.",
    summary: "F critical values, α = .05 and .01",
    intro:
      "Gives the critical values of the F distribution by numerator (df₁) and denominator (df₂) degrees of freedom. Use it to judge the F value from an ANOVA or a regression.",
    howTo: [
      "Choose the significance level (.05 or .01).",
      "Find the numerator degrees of freedom (df₁) in the columns and the denominator (df₂) in the rows.",
      "If the computed F exceeds the value where they meet, the result is significant.",
    ],
    sections: [
      {
        heading: "Finding the degrees of freedom",
        bullets: [
          "One-way ANOVA: df₁ = groups − 1, df₂ = total observations − groups.",
          "Regression: df₁ = number of predictors, df₂ = n − predictors − 1.",
          "Levene's test: the same degrees of freedom as the ANOVA.",
        ],
      },
    ],
    faq: [
      {
        q: "Does the order of df₁ and df₂ matter?",
        a: "Yes. F(2, 27) and F(27, 2) are different distributions. The first value is always the between-groups (model) df and the second the within-groups (error) df.",
      },
      {
        q: "What about degrees of freedom missing from the table?",
        a: "Type both into the calculator above; the critical value and the p-value are computed exactly.",
      },
    ],
    keywords: ["f table", "f distribution", "anova table", "critical value"],
  },

  "test-selector": {
    name: "Which statistical test should I use?",
    title: "Which Statistical Test Should I Use? Test Selection Guide",
    description:
      "Answer a few questions and find the right statistical test for your data, based on your goal, the type of variables, the number of groups and normality.",
    summary: "The right test in a few questions",
    intro:
      "Walks you step by step to the test that fits your research question, the type of your variables and your group structure, then takes you to its calculator.",
    howTo: [
      "Choose your goal: compare groups, examine a relationship or predict.",
      "State the type of your dependent variable, the number of groups and whether the groups are independent.",
      "Say whether normality holds; if unsure, run the normality test first.",
      "Read the recommended test and the reasoning, then open the calculator.",
    ],
    sections: [
      {
        heading: "The questions behind the choice",
        bullets: [
          "What do you want to do: find a difference, a relationship or a prediction?",
          "Is the dependent variable continuous, ordinal or categorical?",
          "How many groups or measurements are there?",
          "Are the measurements independent or from the same people?",
          "Do the parametric assumptions (normality, homogeneity of variance) hold?",
        ],
      },
      {
        heading: "Quick summary",
        bullets: [
          "Two independent groups: independent samples t-test → otherwise Mann-Whitney U.",
          "Two dependent measurements: paired t-test → otherwise Wilcoxon.",
          "Three or more independent groups: one-way ANOVA → otherwise Kruskal-Wallis.",
          "Three or more dependent measurements: repeated measures ANOVA → otherwise Friedman.",
          "Two categorical variables: chi-square test of independence.",
          "Relationship between two continuous variables: Pearson → otherwise Spearman.",
        ],
      },
    ],
    faq: [
      {
        q: "Can Likert scale data be analysed with parametric tests?",
        a: "Scale scores formed by summing or averaging several items are usually treated as continuous, and parametric tests apply when normality holds. A single Likert item is ordinal; nonparametric tests suit it better.",
      },
      {
        q: "Which test for a small sample?",
        a: "With fewer than 30 observations per group, test normality. If it fails, choose the nonparametric counterpart; these tests are more reliable in small samples.",
      },
    ],
    keywords: ["which test", "choose test", "test selection", "decision tree"],
  },
};
