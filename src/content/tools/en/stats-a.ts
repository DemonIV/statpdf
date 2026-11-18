import type { ToolContentMap } from "../types";

// Descriptive statistics and parametric tests.

export const enStatsA: ToolContentMap = {
  "descriptive-statistics": {
    name: "Descriptive statistics",
    title: "Descriptive Statistics Calculator: Mean, Median, Standard Deviation",
    description:
      "Paste your data to get the mean, median, mode, standard deviation, variance, quartiles, skewness, kurtosis and confidence interval, with a histogram and box plot.",
    summary: "Mean, SD, quartiles, skewness, charts",
    intro:
      "Summarizes the center, spread and shape of one variable on a single screen. Results use the same formulas as SPSS and Excel, so the table can go straight into your paper.",
    howTo: [
      "Copy a column from Excel or SPSS and paste it into the box. Values can be separated by spaces, line breaks or semicolons.",
      "Decimal points and decimal commas are both accepted; the number of values read is shown under the box.",
      "Review the summary table, histogram and box plot. Outliers are listed separately.",
      "Copy the APA sentence or download a chart as PNG.",
    ],
    sections: [
      {
        heading: "What is calculated",
        bullets: [
          "Center: arithmetic mean, median, mode, geometric mean (when all values are positive).",
          "Spread: standard deviation, variance, standard error, range, interquartile range, coefficient of variation.",
          "Shape: skewness and kurtosis with their standard errors, 95% confidence interval of the mean.",
          "Position: minimum, maximum, first and third quartile.",
        ],
      },
      {
        heading: "Reading skewness and kurtosis",
        paragraphs: [
          "Skewness describes symmetry and kurtosis describes tail weight. Both are near zero for a normal distribution. A common rule in the social sciences treats values within ±1.5 (Tabachnick & Fidell) or ±2 (George & Mallery) as close enough to normal.",
          "The values reported here are the adjusted statistics SPSS reports (G1 and G2). Kurtosis is excess kurtosis: 0 for a normal distribution.",
        ],
      },
      {
        heading: "Outliers",
        paragraphs: [
          "Outliers are flagged with Tukey's fences: observations below Q1 − 1.5 × IQR or above Q3 + 1.5 × IQR. These are the points drawn beyond the whiskers of the box plot. Check for data entry errors before removing any of them.",
        ],
      },
    ],
    faq: [
      {
        q: "Is this the sample or the population standard deviation?",
        a: "The sample standard deviation (dividing by n − 1) is reported by default because that is what research uses. The population value is listed in the table as well.",
      },
      {
        q: "Which quartile method is used?",
        a: "Linear interpolation (type 7), the default in R and Excel's QUARTILE.INC. SPSS uses a weighted-average method, so results can differ slightly in small samples.",
      },
      {
        q: "How many values can I enter?",
        a: "There is no limit; tens of thousands of values work fine. The calculation runs in your browser, so your data is never sent to a server.",
      },
    ],
    keywords: ["mean", "median", "mode", "summary statistics", "skewness", "kurtosis", "histogram", "box plot", "outliers"],
  },

  "standard-deviation": {
    name: "Standard deviation and variance",
    title: "Standard Deviation Calculator (Step by Step) and Variance",
    description:
      "Calculate standard deviation and variance with the sample and population formulas. The mean, deviations and sum of squares are shown step by step.",
    summary: "Sample and population SD, worked steps",
    intro:
      "Gives the standard deviation together with the working: each value's deviation from the mean, its square and the sum of squares. Handy for checking homework and exam solutions.",
    howTo: [
      "Type or paste your values into the box.",
      "Read the sample (n − 1) and population (N) results side by side.",
      "Follow the mean, the deviations and the sum of squares in the step-by-step table.",
    ],
    sections: [
      {
        heading: "Formula",
        formula: "s = √( Σ(xᵢ − x̄)² / (n − 1) )      σ = √( Σ(xᵢ − μ)² / N )",
        paragraphs: [
          "Divide by n − 1 (s) when your data is a sample drawn from a larger population. Divide by N (σ) when the data is the entire population. Variance is the square of the standard deviation.",
        ],
      },
      {
        heading: "What the standard deviation tells you",
        paragraphs: [
          "It shows how far values typically fall from the mean, in the units of the data. For roughly normal data about 68% of observations lie within ±1 and 95% within ±2 standard deviations of the mean.",
        ],
      },
    ],
    faq: [
      {
        q: "Why divide by n − 1?",
        a: "The sample mean is computed from the same data, which makes the deviations a little too small. Dividing by n − 1 (Bessel's correction) gives an unbiased estimate of the population variance.",
      },
      {
        q: "Is the standard deviation the same as the standard error?",
        a: "No. The standard deviation describes the spread of observations; the standard error (s / √n) describes the uncertainty of the sample mean.",
      },
    ],
    keywords: ["variance", "sd", "deviation", "sum of squares"],
  },

  "normality-test": {
    name: "Normality tests",
    title: "Normality Test Calculator: Shapiro-Wilk, Kolmogorov-Smirnov, Q-Q Plot",
    description:
      "Check whether your data is normally distributed with the Shapiro-Wilk, Kolmogorov-Smirnov (Lilliefors), Anderson-Darling and Jarque-Bera tests and a Q-Q plot.",
    summary: "Shapiro-Wilk, K-S, Q-Q plot",
    intro:
      "Tests the normality assumption before you run a parametric test. It returns four tests, skewness and kurtosis, a histogram and a Q-Q plot together, so the decision does not rest on a single number.",
    howTo: [
      "Paste the values of one variable (at least 3; up to 5000 for Shapiro-Wilk).",
      "Choose the significance level (0.05 by default).",
      "Read the test table: when p is above the significance level, normality is not rejected.",
      "Check how closely the points follow the line in the Q-Q plot.",
    ],
    sections: [
      {
        heading: "Which test to report",
        bullets: [
          "Shapiro-Wilk: the most powerful test for small and medium samples (n < 50, in practice up to 2000); report this one in most cases.",
          "Kolmogorov-Smirnov with Lilliefors correction: the test in SPSS output; preferred for large samples.",
          "Anderson-Darling: sensitive to departures in the tails.",
          "Jarque-Bera: based on skewness and kurtosis; suited to large samples.",
        ],
      },
      {
        heading: "Interpreting the result",
        paragraphs: [
          "The null hypothesis is that the data is normally distributed. If p > .05 there is no significant departure from normality and parametric tests can be used. If p ≤ .05 the distribution differs significantly from normal.",
          "With large samples (n > 200) the tests flag even trivial departures. In that case decide from skewness and kurtosis, the histogram and the Q-Q plot.",
        ],
      },
    ],
    faq: [
      {
        q: "What if my data is not normal?",
        a: "Use the nonparametric counterpart: Mann-Whitney U for two independent groups, Wilcoxon for paired measurements, Kruskal-Wallis for three or more groups. A log or square-root transformation is another option.",
      },
      {
        q: "Should normality be tested for each group separately?",
        a: "Yes. For t-tests and ANOVA the assumption is normality within each group, so test each group's data on its own. In regression, check the normality of the residuals.",
      },
      {
        q: "Does it match SPSS?",
        a: "Shapiro-Wilk uses Royston's (1995) algorithm and Kolmogorov-Smirnov uses the Lilliefors significance correction, producing the same statistics as SPSS and R.",
      },
    ],
    keywords: ["shapiro", "kolmogorov", "smirnov", "lilliefors", "anderson", "jarque", "qq plot", "normal distribution"],
  },

  "z-score": {
    name: "Z-score calculator",
    title: "Z-Score Calculator: Raw Score, Z and Percentile",
    description:
      "Convert a raw score to a z-score, a z-score to a percentile and a probability, or compute z-scores for every value in a data set at once.",
    summary: "Raw score ↔ z ↔ percentile",
    intro:
      "Shows how many standard deviations a value lies from the mean and which percentile that is on the normal distribution. Use it for a single score or for a whole data set.",
    howTo: [
      "Enter the raw score, the mean and the standard deviation; the z-score and percentile appear instantly.",
      "To go the other way, enter a z-score and read the raw score.",
      "In the data set tab, paste your values to list the z-score and T-score of each one.",
    ],
    sections: [
      {
        heading: "Formula",
        formula: "z = (x − μ) / σ",
        paragraphs: [
          "z = 0 is the mean and z = 1 is one standard deviation above it. A T-score carries the same information on a scale with mean 50 and standard deviation 10: T = 50 + 10z.",
        ],
      },
      {
        heading: "What z-scores are used for",
        bullets: [
          "Comparing scores from different scales, such as two different exams.",
          "Spotting outliers: observations with |z| > 3 are usually treated as outliers.",
          "Finding the share of values below a score (its percentile).",
        ],
      },
    ],
    faq: [
      {
        q: "How is the percentile calculated?",
        a: "From the cumulative distribution function of the standard normal distribution. For z = 1.00 the percentile is 84.13%, meaning 84.13% of values fall below that score. This reading assumes the data is roughly normal.",
      },
      {
        q: "What does a negative z-score mean?",
        a: "The value is below the mean. z = −1.5 is one and a half standard deviations below it.",
      },
    ],
    keywords: ["standard score", "t score", "percentile", "z value"],
  },

  "one-sample-t-test": {
    name: "One-sample t-test",
    title: "One-Sample t-Test Calculator",
    description:
      "Compare a sample mean with a known or hypothesized value. Get t, degrees of freedom, p-value, confidence interval and Cohen's d with an APA report.",
    summary: "t, df, p, 95% CI, Cohen's d",
    intro:
      "Tests whether the mean of one group differs significantly from a fixed test value, such as the midpoint of a scale or a national average.",
    howTo: [
      "Paste the raw data or enter summary statistics (mean, standard deviation, n).",
      "Type the test value (μ₀) to compare against.",
      "Choose the direction of the hypothesis and the significance level.",
      "Copy the result table and the APA sentence.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When you have a single group and a fixed value to compare it with. Is a class's exam average different from the national average of 70? Are scale scores above the midpoint of 3?",
        ],
      },
      {
        heading: "Assumptions",
        bullets: [
          "The variable is continuous (interval or ratio).",
          "Observations are independent.",
          "The data is approximately normal; with n ≥ 30 the test is robust to violations.",
        ],
        formula: "t = (x̄ − μ₀) / (s / √n),   df = n − 1",
      },
    ],
    faq: [
      {
        q: "How do I interpret Cohen's d?",
        a: "d = (x̄ − μ₀) / s. By Cohen's benchmarks 0.2 is small, 0.5 medium and 0.8 large. The p-value says whether a difference exists; d says how large it is.",
      },
      {
        q: "One-tailed or two-tailed?",
        a: "Use a one-tailed test only if your hypothesis stated the direction of the difference before data collection. If it only says 'differs', or if you are unsure, use two-tailed.",
      },
    ],
    keywords: ["single sample", "one sample", "t test"],
  },

  "independent-t-test": {
    name: "Independent samples t-test",
    title: "Independent Samples t-Test Calculator (Student and Welch)",
    description:
      "Compare the means of two independent groups. Levene's test, Student and Welch t, p-value, confidence interval, Cohen's d and a ready APA sentence.",
    summary: "t, Welch, Levene, Cohen's d, APA",
    intro:
      "Tests whether the means of two separate groups (treatment and control, for example) differ significantly. It checks equality of variances with Levene's test and marks the row you should report.",
    howTo: [
      "Paste each group's data into its own box. If you only have summary values, use the 'Summary statistics' tab and enter mean, standard deviation and n.",
      "Choose the direction of the hypothesis and the significance level.",
      "Look at Levene's test: if p > .05 report the 'equal variances' row, otherwise the Welch row. The tool marks the right one.",
      "Copy the APA sentence into your results section.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When the dependent variable is continuous, the independent variable has two categories and each participant belongs to only one group. If the same people were measured twice, use the paired samples t-test.",
        ],
      },
      {
        heading: "Assumptions",
        bullets: [
          "Observations are independent and the groups are separate.",
          "The dependent variable is approximately normal in each group (robust when each group has n ≥ 30).",
          "Variances are homogeneous. When they are not, use Welch's t-test; Welch can safely be reported even when the assumption holds.",
        ],
        formula: "t = (x̄₁ − x̄₂) / √( s²ₚ (1/n₁ + 1/n₂) ),   df = n₁ + n₂ − 2",
      },
      {
        heading: "Effect size",
        paragraphs: [
          "Cohen's d is the difference between the means divided by the pooled standard deviation: 0.2 small, 0.5 medium, 0.8 large. Hedges' g, which corrects the bias in small samples, is reported too.",
        ],
      },
    ],
    faq: [
      {
        q: "What if Levene's test is significant?",
        a: "The variances are unequal; report t, degrees of freedom and p from the 'equal variances not assumed' (Welch) row. Fractional degrees of freedom are normal for Welch's test.",
      },
      {
        q: "Do the groups need to be the same size?",
        a: "No. But when group sizes are very unequal and variances differ, Student's t can mislead; use Welch's test in that case.",
      },
      {
        q: "What if the data is not normal?",
        a: "With small samples and non-normal data, use the Mann-Whitney U test.",
      },
    ],
    keywords: ["independent groups", "two groups", "student", "welch", "levene", "unpaired"],
  },

  "paired-t-test": {
    name: "Paired samples t-test",
    title: "Paired Samples t-Test Calculator (Dependent t-Test)",
    description:
      "Compare two paired measurements such as pre-test and post-test. Get t, p-value, confidence interval of the difference, Cohen's d and an APA report.",
    summary: "Pre-test vs post-test, t, p, d",
    intro:
      "Tests whether the mean difference between two measurements taken from the same people (pre-test and post-test) or from matched pairs differs from zero.",
    howTo: [
      "Paste the first and second measurement into the two boxes in the same order. Each row must belong to the same person.",
      "Choose the direction of the hypothesis and the significance level.",
      "Read the mean difference, t, the confidence interval and the effect size.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When measurements are dependent: the same participants before and after training, the same patient under two treatments, or matched pairs such as twins or couples.",
        ],
      },
      {
        heading: "Assumptions",
        bullets: [
          "Pairs are independent of each other.",
          "The differences between the two measurements are approximately normal. It is the differences, not the measurements themselves, that matter.",
        ],
        formula: "t = d̄ / (s_d / √n),   df = n − 1",
      },
    ],
    faq: [
      {
        q: "Which effect size is reported?",
        a: "d_z = d̄ / s_d, the mean difference divided by the standard deviation of the differences. This is also the value G*Power uses in power analyses.",
      },
      {
        q: "What if the two boxes have different numbers of values?",
        a: "Every observation needs a partner in a paired test. The tool warns you when the counts differ; remove people with a missing measurement from both lists.",
      },
      {
        q: "What if the differences are not normal?",
        a: "Use the Wilcoxon signed-rank test.",
      },
    ],
    keywords: ["dependent samples", "pre test", "post test", "paired", "matched pairs", "repeated"],
  },

  "one-way-anova": {
    name: "One-way ANOVA",
    title: "One-Way ANOVA Calculator: F Test, Tukey HSD and Effect Size",
    description:
      "Compare the means of three or more groups. ANOVA table, Levene's test, Welch's F, Tukey HSD, Games-Howell and Bonferroni post hoc tests, eta squared and an APA report.",
    summary: "F, η², Tukey HSD, Welch",
    intro:
      "Tests with a single F test whether the means of three or more independent groups differ, then shows which groups differ through post hoc comparisons.",
    howTo: [
      "Paste the data with each group in its own column (you can copy the columns together from Excel), or add groups and fill the boxes one by one.",
      "Read F and p in the ANOVA table.",
      "If Levene's test is significant report Welch's F and Games-Howell; otherwise the classic F and Tukey HSD.",
      "Use the post hoc table to see which groups differ.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When the dependent variable is continuous and the independent variable has three or more categories. With two groups the result equals a t-test (F = t²). ANOVA is used instead of several t-tests because repeated testing inflates the Type I error rate.",
        ],
      },
      {
        heading: "Assumptions",
        bullets: [
          "Observations are independent.",
          "The dependent variable is approximately normal in each group.",
          "Group variances are homogeneous (Levene's test). If not, use Welch's ANOVA and Games-Howell.",
        ],
        formula: "F = MS_between / MS_within",
      },
      {
        heading: "Effect size",
        paragraphs: [
          "Eta squared (η²) is the share of total variance explained by group: .01 small, .06 medium, .14 large. Omega squared (ω²) is a less biased estimate of the same quantity and is preferred in small samples.",
        ],
      },
    ],
    faq: [
      {
        q: "Tukey, Bonferroni or Games-Howell?",
        a: "Tukey HSD is the standard choice when variances are homogeneous. Use Games-Howell when they are not. Bonferroni is more conservative and suits a small number of planned comparisons.",
      },
      {
        q: "F is significant but no pairwise comparison is. Why?",
        a: "The F test examines all means jointly, while post hoc tests control the error rate and are more conservative. This can happen when F is only just significant.",
      },
      {
        q: "Can group sizes differ?",
        a: "Yes. The Tukey-Kramer adjustment is applied automatically for unequal groups.",
      },
    ],
    keywords: ["analysis of variance", "anova", "tukey", "post hoc", "games howell", "bonferroni", "eta squared"],
  },

  "repeated-measures-anova": {
    name: "Repeated measures ANOVA",
    title: "Repeated Measures ANOVA Calculator (Mauchly and Greenhouse-Geisser)",
    description:
      "Compare three or more measurements from the same people. Mauchly's sphericity test, Greenhouse-Geisser and Huynh-Feldt corrections, partial eta squared and pairwise comparisons.",
    summary: "F, sphericity, GG correction",
    intro:
      "Tests the difference between the means of measurements taken from the same participants at three or more times or conditions. It tests the sphericity assumption and gives corrected results when needed.",
    howTo: [
      "Paste the data with one participant per row and one measurement per column (copy straight from Excel).",
      "Look at Mauchly's test: if p > .05 report the 'sphericity assumed' row, otherwise the Greenhouse-Geisser row.",
      "Read the Bonferroni-adjusted pairwise comparisons to see which measurements differ.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "It extends the paired t-test to three or more measurements: pre-test, post-test and follow-up, or the same people's performance under three conditions.",
        ],
      },
      {
        heading: "The sphericity assumption",
        paragraphs: [
          "The variances of the differences between every pair of measurements should be equal. A significant Mauchly's test means the assumption is violated and the degrees of freedom are corrected by epsilon (ε). Use Greenhouse-Geisser when its ε is below .75 and Huynh-Feldt when it is above.",
        ],
      },
    ],
    faq: [
      {
        q: "What happens to participants with a missing measurement?",
        a: "Rows with any missing measurement are left out (listwise deletion), and the number of removed rows is reported.",
      },
      {
        q: "What if normality is violated?",
        a: "Use the Friedman test, its nonparametric counterpart.",
      },
    ],
    keywords: ["within subjects", "repeated", "mauchly", "greenhouse", "geisser", "sphericity"],
  },

  "two-way-anova": {
    name: "Two-way ANOVA",
    title: "Two-Way ANOVA Calculator: Main Effects and Interaction",
    description:
      "Test the main effects of two factors and their interaction. Type III sums of squares, F, p, partial eta squared and a table of cell means.",
    summary: "Main effects, interaction, partial η²",
    intro:
      "Tests the separate and joint effects of two categorical independent variables (gender and teaching method, for example) on a continuous dependent variable.",
    howTo: [
      "Paste the data in three columns: first factor, second factor, dependent variable. Each row is one observation.",
      "Factor levels can be text or numbers ('Female', 'Male' or 1, 2).",
      "Look at the interaction row of the ANOVA table first; if it is significant, do not interpret the main effects on their own.",
      "Use the table of cell means to see the direction of the interaction.",
    ],
    sections: [
      {
        heading: "What an interaction means",
        paragraphs: [
          "The effect of one factor depends on the level of the other. If a teaching method raises achievement for girls but not for boys, there is an interaction. When it is significant the main effects can mislead; examine the cell means.",
        ],
      },
      {
        heading: "How it is calculated",
        paragraphs: [
          "Type III sums of squares, the SPSS default, are used so that results stay correct with unequal cell sizes. In balanced designs all methods agree.",
        ],
        bullets: [
          "Assumptions: independent observations, normality within each cell, homogeneity of variances.",
          "Each cell needs at least two observations.",
        ],
      },
    ],
    faq: [
      {
        q: "What is partial eta squared?",
        a: "The share of an effect within itself plus error variance: SS_effect / (SS_effect + SS_error). It is the effect size SPSS reports; .01 is small, .06 medium and .14 large.",
      },
      {
        q: "Can I enter data in wide format?",
        a: "No, this tool needs long format: two factor levels and one measurement per row. Arrange your data that way in Excel and copy the three columns together.",
      },
    ],
    keywords: ["factorial", "interaction", "two way", "2x2", "two factor"],
  },

  "proportion-test": {
    name: "Proportion tests",
    title: "Proportion Test Calculator: One- and Two-Proportion z-Test",
    description:
      "Compare a proportion with an expected value or the proportions of two groups. z-test, exact binomial test, confidence intervals and Cohen's h.",
    summary: "One/two proportion z, binomial, CI",
    intro:
      "Tests proportions in yes-or-no data: does a proportion differ from a given value, and do two groups differ from each other?",
    howTo: [
      "Choose the one-proportion or the two-proportion tab.",
      "Enter the number of events (people who said 'yes', for example) and the total number of observations.",
      "For the one-proportion test, type the expected proportion to compare against (0.50, for example).",
      "Read z, the p-value and the confidence interval.",
    ],
    sections: [
      {
        heading: "Methods used",
        bullets: [
          "One proportion: a z-test based on the normal approximation, plus the exact binomial test for small samples. The confidence interval uses the Wilson method.",
          "Two proportions: a z-test with the pooled proportion. It is equivalent to the 2×2 chi-square test (z² = χ²).",
          "Effect size: Cohen's h (0.2 small, 0.5 medium, 0.8 large).",
        ],
      },
      {
        heading: "Conditions",
        paragraphs: [
          "For the normal approximation to hold, each group should have at least 5 (preferably 10) expected events and non-events. Otherwise report the exact binomial result for one proportion, or Fisher's exact test for two.",
        ],
      },
    ],
    faq: [
      {
        q: "Why the Wilson confidence interval?",
        a: "The classic Wald interval fails when the proportion is near 0 or 1 and in small samples. The Wilson interval keeps close to its nominal coverage in those cases and is the method recommended today.",
      },
      {
        q: "Can I enter percentages?",
        a: "The test works on counts. If you have a percentage and a sample size, compute the number of events as n × proportion and round to a whole number.",
      },
    ],
    keywords: ["proportion", "percentage", "binomial", "z test"],
  },
};
