import type { ToolContentMap } from "../types";

// Nonparametric tests, relationships and models.

export const enStatsB: ToolContentMap = {
  "mann-whitney-u": {
    name: "Mann-Whitney U test",
    title: "Mann-Whitney U Test Calculator",
    description:
      "Compare two independent groups that are not normally distributed. U, z, p-value, mean ranks, medians and effect size (r) with an APA report.",
    summary: "U, z, p, mean ranks, r",
    intro:
      "The nonparametric counterpart of the independent samples t-test. It compares the distributions of two independent groups through ranks and does not require normality.",
    howTo: [
      "Paste each group's data into its own box.",
      "Choose the direction of the hypothesis and the significance level.",
      "Read U, z and p, the mean ranks and the medians.",
      "Copy the APA sentence.",
    ],
    sections: [
      {
        heading: "When to use it",
        bullets: [
          "The dependent variable is ordinal, such as a single Likert item.",
          "Continuous data is not normal and the sample is small.",
          "The data has outliers that would distort a t-test.",
        ],
      },
      {
        heading: "Calculation and interpretation",
        paragraphs: [
          "All values from both groups are ranked together and U is computed from the rank sums. z and p come from the normal approximation with a correction for ties and a continuity correction. For small samples without ties the exact p-value is given too.",
          "The effect size is r = |z| / √N: .1 small, .3 medium, .5 large. Report medians and mean ranks rather than means.",
        ],
      },
    ],
    faq: [
      {
        q: "Is U the same value SPSS reports?",
        a: "Yes. SPSS reports the smaller of the two U values; the tool shows both and the smaller one. z and p include the tie correction.",
      },
      {
        q: "Does the test compare medians?",
        a: "Not exactly. It tests the probability that a randomly chosen value from one group exceeds one from the other. If the two distributions have a similar shape, the result can be read as a difference in medians.",
      },
    ],
    keywords: ["mann whitney", "wilcoxon rank sum", "nonparametric", "two groups"],
  },

  "wilcoxon-signed-rank": {
    name: "Wilcoxon signed-rank test",
    title: "Wilcoxon Signed-Rank Test Calculator",
    description:
      "Compare two paired measurements without assuming normality. Positive and negative ranks, z, p-value and effect size with an APA report.",
    summary: "Z, p, positive/negative ranks, r",
    intro:
      "The nonparametric counterpart of the paired samples t-test. It tests pre-test and post-test differences by ranking their sizes.",
    howTo: [
      "Paste the first and second measurement into the two boxes in the same order.",
      "Choose the direction of the hypothesis and the significance level.",
      "Read the counts and sums of negative and positive ranks, z and p.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When you measured the same people twice and the differences are not normal, the sample is small, or the data is ordinal.",
        ],
      },
      {
        heading: "Calculation",
        paragraphs: [
          "The difference is taken for each pair, pairs with a zero difference are dropped, and the absolute differences are ranked and summed by sign. z comes from the normal approximation with a tie correction; the exact p-value is shown for small samples.",
          "The effect size is r = |z| / √n, where n is the number of pairs with a non-zero difference.",
        ],
      },
    ],
    faq: [
      {
        q: "What happens to pairs with a zero difference?",
        a: "They are removed from the analysis; SPSS lists them as 'ties'. The effective sample size is the count after removing them.",
      },
      {
        q: "How does it differ from the sign test?",
        a: "The sign test only looks at the direction of each difference. Wilcoxon also uses its size, which makes it more powerful.",
      },
    ],
    keywords: ["wilcoxon", "signed rank", "paired", "nonparametric", "pre post"],
  },

  "kruskal-wallis": {
    name: "Kruskal-Wallis H test",
    title: "Kruskal-Wallis H Test Calculator with Dunn's Post Hoc Test",
    description:
      "Compare three or more independent groups without assuming normality. H, degrees of freedom, p-value, mean ranks, Dunn's test and effect size.",
    summary: "H, p, mean ranks, Dunn",
    intro:
      "The nonparametric counterpart of one-way ANOVA. It compares the distributions of three or more independent groups through ranks.",
    howTo: [
      "Paste the data with each group in its own column, or enter the groups one by one.",
      "Read the H statistic and the p-value.",
      "If the result is significant, review the Bonferroni-adjusted pairwise comparisons from Dunn's test.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When ANOVA's normality or homogeneity assumptions fail, the sample is small, or the dependent variable is ordinal.",
        ],
      },
      {
        heading: "Calculation and interpretation",
        paragraphs: [
          "All values are ranked together; H is computed from the differences between the groups' mean ranks and corrected for ties. H is evaluated against the chi-square distribution with k − 1 degrees of freedom.",
          "The effect size is epsilon squared (ε²). A significant result says at least one group differs; Dunn's test shows which.",
        ],
      },
    ],
    faq: [
      {
        q: "Which post hoc test is used?",
        a: "Dunn's test. It uses the ranks and pooled variance from the whole data set, with p-values adjusted by the Bonferroni method. It matches the 'pairwise comparisons' output in SPSS.",
      },
      {
        q: "Can I use Mann-Whitney U for the pairwise comparisons?",
        a: "You can, but ranks are recomputed for each comparison and the significance level must be divided by the number of comparisons. Dunn's test is designed for this purpose.",
      },
    ],
    keywords: ["kruskal", "wallis", "nonparametric anova", "dunn", "three groups"],
  },

  friedman: {
    name: "Friedman test",
    title: "Friedman Test Calculator with Kendall's W",
    description:
      "Compare three or more measurements from the same people without assuming normality. Chi-square, p-value, mean ranks, Kendall's W and pairwise comparisons.",
    summary: "χ², p, Kendall's W, mean ranks",
    intro:
      "The nonparametric counterpart of repeated measures ANOVA. It ranks each participant's measurements against each other to test the difference between conditions.",
    howTo: [
      "Paste the data with one participant per row and one measurement per column.",
      "Read the chi-square statistic, the p-value and the mean ranks.",
      "If the result is significant, review the Bonferroni-adjusted Wilcoxon pairwise comparisons.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "When the same people were measured three or more times and the normality assumption of repeated measures ANOVA fails, or the data is ordinal.",
        ],
      },
      {
        heading: "Effect size",
        paragraphs: [
          "Kendall's W (coefficient of concordance) runs from 0 to 1: W = χ² / (n(k − 1)). Values of .1, .3 and .5 are read as small, medium and large.",
        ],
      },
    ],
    faq: [
      {
        q: "What happens to rows with missing data?",
        a: "Participants with any missing measurement are left out of the analysis.",
      },
      {
        q: "How are the pairwise comparisons done?",
        a: "A Wilcoxon signed-rank test is run for every pair of measurements and each p-value is multiplied by the number of comparisons (Bonferroni).",
      },
    ],
    keywords: ["friedman", "kendall w", "repeated measures", "nonparametric"],
  },

  "chi-square-independence": {
    name: "Chi-square test of independence",
    title: "Chi-Square Test of Independence Calculator (Contingency Table)",
    description:
      "Test the association between two categorical variables from a contingency table. Chi-square, p-value, expected counts, Cramér's V, Yates' correction and Fisher's exact test.",
    summary: "χ², p, Cramér's V, Fisher",
    intro:
      "Tests whether two categorical variables (gender and preference, for example) are independent, using a contingency table. For 2×2 tables it also gives Fisher's exact test and Yates' correction.",
    howTo: [
      "Choose the number of rows and columns, or copy your table from Excel and paste it.",
      "Enter observed counts (numbers of people) in the cells, not percentages.",
      "Read chi-square, degrees of freedom and the p-value.",
      "If you see the warning about expected counts below 5, report Fisher's exact test (2×2 tables).",
    ],
    sections: [
      {
        heading: "Assumptions",
        bullets: [
          "Each observation falls in exactly one cell and observations are independent.",
          "No more than 20% of expected counts are below 5 and none is below 1.",
          "Cells hold counts, not percentages.",
        ],
        formula: "χ² = Σ (O − E)² / E,   df = (rows − 1)(columns − 1)",
      },
      {
        heading: "Effect size and residuals",
        paragraphs: [
          "Cramér's V expresses the strength of association from 0 to 1 and equals phi for 2×2 tables. Adjusted standardized residuals show which cells drive a significant result: cells with an absolute value above 1.96 differ significantly from what was expected.",
        ],
      },
    ],
    faq: [
      {
        q: "When should I use Fisher's exact test?",
        a: "In a 2×2 table when any expected count is below 5 or the total sample is small (n < 20). The tool warns you in that case and shows the Fisher result.",
      },
      {
        q: "Do I need Yates' correction?",
        a: "It applies only to 2×2 tables and makes chi-square slightly smaller. SPSS shows it in the 'continuity correction' row. Fisher's exact test is now generally preferred for small samples.",
      },
      {
        q: "How do I interpret Cramér's V?",
        a: "It depends on the degrees of freedom; for a 2×2 table .1 is small, .3 medium and .5 large.",
      },
    ],
    keywords: ["chi square", "chi squared", "crosstab", "contingency", "fisher", "cramer"],
  },

  "chi-square-goodness": {
    name: "Chi-square goodness of fit",
    title: "Chi-Square Goodness of Fit Test Calculator",
    description:
      "Test whether observed frequencies fit an expected distribution. Chi-square, degrees of freedom, p-value, residuals and Cohen's w.",
    summary: "χ², p, expected counts, w",
    intro:
      "Tests whether the observed distribution of one categorical variable matches equal proportions or proportions you specify.",
    howTo: [
      "Enter the category names and observed counts.",
      "Choose the expected distribution: equal proportions or your own.",
      "Read chi-square and the p-value, and the residuals that show which categories depart from expectation.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "Is a die fair? Are students spread evenly across four departments? Does the gender split in the sample match the 52–48% split in the population?",
        ],
        formula: "χ² = Σ (O − E)² / E,   df = k − 1",
      },
      {
        heading: "Conditions",
        bullets: [
          "All expected counts should be at least 5.",
          "Expected proportions should sum to 1 (or 100%); the tool rescales them automatically.",
        ],
      },
    ],
    faq: [
      {
        q: "What is Cohen's w?",
        a: "The effect size for the goodness of fit test: w = √(χ² / n). Values of .1, .3 and .5 are small, medium and large.",
      },
      {
        q: "How does it differ from the test of independence?",
        a: "Goodness of fit compares the distribution of one variable with expected proportions. The test of independence examines the association between two variables.",
      },
    ],
    keywords: ["goodness of fit", "one sample chi square", "expected frequencies"],
  },

  mcnemar: {
    name: "McNemar test",
    title: "McNemar Test Calculator (Paired 2×2 Table)",
    description:
      "Compare yes-or-no answers from the same people at two times. McNemar chi-square, continuity correction, exact binomial p-value and odds ratio.",
    summary: "Paired proportions, χ², exact p",
    intro:
      "Tests whether a binary variable changed between two measurements of the same people, such as 'pass / fail' rates before and after training.",
    howTo: [
      "Enter four counts in the 2×2 table: yes at both times, yes only the first time, yes only the second time, no at both times.",
      "The test uses only the people who changed (discordant pairs).",
      "Report the exact p-value when there are fewer than 25 discordant pairs.",
    ],
    sections: [
      {
        heading: "When to use it",
        paragraphs: [
          "To compare two dependent (paired) proportions. If the groups are independent, use the chi-square test of independence.",
        ],
        formula: "χ² = (|b − c| − 1)² / (b + c),   df = 1",
      },
      {
        heading: "Interpretation",
        paragraphs: [
          "b and c are the discordant pairs (yes→no and no→yes). With no change they should be equal. A significant result shows that change in one direction outweighs the other.",
        ],
      },
    ],
    faq: [
      {
        q: "Why are concordant pairs ignored?",
        a: "People who gave the same answer both times carry no information about change. The test only asks whether those who changed split evenly between the two directions.",
      },
    ],
    keywords: ["mcnemar", "paired proportions", "paired chi square"],
  },

  correlation: {
    name: "Correlation calculator",
    title: "Correlation Calculator: Pearson, Spearman and Kendall",
    description:
      "Measure the relationship between two variables with Pearson's r, Spearman's rho and Kendall's tau. p-value, confidence interval, r squared and a scatter plot.",
    summary: "r, rho, tau, p, scatter plot",
    intro:
      "Gives the direction and strength of the relationship between two variables with three coefficients and draws the scatter plot. Notes under the results say which coefficient suits your data.",
    howTo: [
      "Paste X and Y into the two boxes in the same order; each row must belong to the same person.",
      "Compare the Pearson, Spearman and Kendall coefficients and their p-values.",
      "Check the scatter plot for linearity and outliers.",
    ],
    sections: [
      {
        heading: "Which coefficient to use",
        bullets: [
          "Pearson's r: both variables are continuous, the relationship is linear and the data is roughly normal.",
          "Spearman's rho: data is ordinal or non-normal, or the relationship is monotonic rather than linear.",
          "Kendall's tau-b: small samples with many tied values.",
        ],
      },
      {
        heading: "Interpreting the coefficient",
        paragraphs: [
          "The coefficient ranges from −1 to +1. The sign gives the direction and the absolute value the strength. By Cohen's benchmarks .10 is small, .30 medium and .50 large. r² (the coefficient of determination) is the share of variance in one variable explained by the other.",
          "Correlation does not show causation: two variables moving together does not mean one causes the other.",
        ],
        formula: "r = Σ(x − x̄)(y − ȳ) / √( Σ(x − x̄)² · Σ(y − ȳ)² )",
      },
    ],
    faq: [
      {
        q: "How is the confidence interval calculated?",
        a: "With Fisher's z transformation for Pearson's r. The interval widens as the sample shrinks; if it contains zero, the correlation is not significant.",
      },
      {
        q: "What does a significant but weak correlation mean?",
        a: "In large samples even tiny correlations are significant. Significance says the relationship is not zero; judge practical importance from the size of the coefficient and r².",
      },
    ],
    keywords: ["pearson", "spearman", "kendall", "relationship", "correlation coefficient", "scatter"],
  },

  "linear-regression": {
    name: "Simple linear regression",
    title: "Simple Linear Regression Calculator",
    description:
      "Fit a linear regression with one predictor. Slope, intercept, R², F test, coefficient significance, confidence intervals, residual plot and prediction.",
    summary: "Equation, R², F, coefficients, plot",
    intro:
      "Shows how well one independent variable predicts the dependent variable: the regression equation, the variance explained and the significance of the coefficients, with the fitted line on the scatter plot.",
    howTo: [
      "Paste the independent variable (X) and the dependent variable (Y) into the two boxes in the same order.",
      "Read the regression equation, R² and the ANOVA table.",
      "Check that the residual plot shows no clear pattern.",
      "Optionally enter an X value to get a prediction for Y with its prediction interval.",
    ],
    sections: [
      {
        heading: "The model",
        formula: "Ŷ = b₀ + b₁X",
        paragraphs: [
          "b₁ (the slope) is the expected change in Y for a one-unit increase in X. b₀ (the intercept) is the expected value of Y when X is zero. R² is the share of variance in Y explained by X.",
        ],
      },
      {
        heading: "Assumptions",
        bullets: [
          "The relationship is linear (check the scatter plot).",
          "Residuals are independent and approximately normal.",
          "Residual variance is similar at every level of X (homoscedasticity); the residual plot should not fan out.",
        ],
      },
    ],
    faq: [
      {
        q: "What is the standardized coefficient (beta)?",
        a: "The slope you get when both variables are converted to z-scores. In simple regression it equals Pearson's correlation coefficient.",
      },
      {
        q: "Prediction interval or confidence interval?",
        a: "The confidence interval is for the mean of Y at a given X; the prediction interval is for a single new observation and is always wider.",
      },
    ],
    keywords: ["regression", "slope", "prediction", "r squared", "linear model", "least squares"],
  },

  "multiple-regression": {
    name: "Multiple linear regression",
    title: "Multiple Linear Regression Calculator",
    description:
      "Fit a regression with several predictors. B, standard error, beta, t, p, confidence intervals, VIF, R², adjusted R², F and Durbin-Watson.",
    summary: "B, β, t, p, VIF, R², Durbin-Watson",
    intro:
      "Shows how much several independent variables explain the dependent variable together, and what each contributes on its own. It also reports multicollinearity and autocorrelation diagnostics.",
    howTo: [
      "Copy your data table from Excel with its header row and paste it; each column is a variable.",
      "Choose the dependent variable and tick the other columns to include in the model.",
      "Read the model summary (R², adjusted R², F) and the coefficients table.",
      "Check the VIF values: above 10 (or 5 by a stricter rule) signals multicollinearity.",
    ],
    sections: [
      {
        heading: "Reading the coefficients table",
        bullets: [
          "B: the expected change in Y for a one-unit increase in the variable, holding the others constant.",
          "Beta (β): the standardized coefficient, used to compare the relative importance of variables.",
          "t and p: whether the coefficient differs from zero.",
          "VIF and tolerance: multicollinearity among the predictors.",
        ],
        formula: "Ŷ = b₀ + b₁X₁ + b₂X₂ + … + bₖXₖ",
      },
      {
        heading: "Assumptions",
        bullets: [
          "Linearity and normal residuals.",
          "Homoscedasticity.",
          "Independent residuals: Durbin-Watson should lie between 1.5 and 2.5.",
          "No multicollinearity: VIF < 10, tolerance > .10.",
          "Enough data: at least 10–15 observations per predictor is recommended.",
        ],
      },
    ],
    faq: [
      {
        q: "R² or adjusted R²?",
        a: "R² always rises when a variable is added. Adjusted R² penalizes the number of predictors and is better for comparing models with different numbers of variables.",
      },
      {
        q: "Can I include categorical variables?",
        a: "Code two-category variables as 0–1. For variables with three or more categories, create dummy variables, one fewer than the number of categories.",
      },
    ],
    keywords: ["multiple regression", "vif", "beta", "durbin watson", "predictors"],
  },

  "logistic-regression": {
    name: "Logistic regression",
    title: "Binary Logistic Regression Calculator (Odds Ratios)",
    description:
      "Logistic regression for a binary outcome. B, Wald, p, odds ratio with confidence interval, −2 log likelihood, Nagelkerke R² and a classification table.",
    summary: "OR, Wald, Nagelkerke R², classification",
    intro:
      "When the outcome has two values (ill / healthy, pass / fail), it models how the predictors change the probability of that outcome and reports odds ratios.",
    howTo: [
      "Paste your data table with its header row. The dependent variable must be coded 0 and 1.",
      "Choose the dependent variable and the predictors to include.",
      "Read the model chi-square, Nagelkerke R² and the odds ratios in the coefficients table.",
      "Use the classification table to see the percentage classified correctly.",
    ],
    sections: [
      {
        heading: "Interpreting the odds ratio",
        paragraphs: [
          "Exp(B) is the factor by which the odds of the event change for a one-unit increase in the predictor. Above 1 the probability rises, below 1 it falls. OR = 1.50 means the odds increase by 50%. If the confidence interval includes 1, the effect is not significant.",
        ],
        formula: "ln( p / (1 − p) ) = b₀ + b₁X₁ + … + bₖXₖ",
      },
      {
        heading: "Conditions",
        bullets: [
          "The dependent variable has two categories, coded 0–1.",
          "Observations are independent and predictors are not strongly collinear.",
          "At least 10 events of the rarer outcome per predictor is recommended.",
          "If a predictor separates the outcome perfectly (complete separation) the model does not converge; the tool warns you.",
        ],
      },
    ],
    faq: [
      {
        q: "What is Nagelkerke R²?",
        a: "A 'pseudo R²' that resembles R² in linear regression and ranges from 0 to 1. Read it as a relative indicator of fit, not as variance explained.",
      },
      {
        q: "How are the estimates computed?",
        a: "Coefficients are estimated by maximum likelihood with Newton-Raphson iteration. The classification table uses a cut-off of .50.",
      },
    ],
    keywords: ["logistic", "logit", "odds ratio", "wald", "nagelkerke", "binary outcome"],
  },
};
