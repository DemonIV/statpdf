"use client";

import Link from "next/link";
import { useState } from "react";
import { Choice } from "@/components/tools/kit/fields";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { Notice, Results, ToolShell } from "@/components/tools/kit/results";
import { Icon } from "@/components/ui/Icon";
import type { Locale } from "@/lib/i18n/config";
import { toolPath } from "@/lib/i18n/routes";
import { getTool } from "@/lib/tools/registry";
import { ToolLink, type ToolProps } from "./shared";

const TOOL = "test-selector";

type Goal = "compare" | "relate" | "predict" | "reliability";
type Answers = Partial<{
  goal: Goal;
  dv: "continuous" | "ordinal" | "categorical";
  groups: "one" | "two" | "many";
  design: "independent" | "dependent";
  factors: "one" | "two";
  normal: "yes" | "no" | "unsure";
  rel: "continuous" | "ordinal" | "categorical";
  outcome: "continuous" | "binary";
  predictors: "one" | "many";
  reliability: "raters" | "scale";
}>;

const NAMES: Record<string, Record<Locale, string>> = {
  "one-sample-t-test": { tr: "Tek örneklem t-testi", en: "One-sample t-test" },
  "independent-t-test": { tr: "Bağımsız örneklemler t-testi", en: "Independent samples t-test" },
  "paired-t-test": { tr: "Eşleştirilmiş örneklemler t-testi", en: "Paired samples t-test" },
  "one-way-anova": { tr: "Tek yönlü ANOVA", en: "One-way ANOVA" },
  "two-way-anova": { tr: "İki yönlü ANOVA", en: "Two-way ANOVA" },
  "repeated-measures-anova": { tr: "Tekrarlı ölçümler ANOVA", en: "Repeated measures ANOVA" },
  "mann-whitney-u": { tr: "Mann-Whitney U testi", en: "Mann-Whitney U test" },
  "wilcoxon-signed-rank": { tr: "Wilcoxon işaretli sıralar testi", en: "Wilcoxon signed-rank test" },
  "kruskal-wallis": { tr: "Kruskal-Wallis H testi", en: "Kruskal-Wallis H test" },
  friedman: { tr: "Friedman testi", en: "Friedman test" },
  "chi-square-independence": { tr: "Ki-kare bağımsızlık testi", en: "Chi-square test of independence" },
  "chi-square-goodness": { tr: "Ki-kare uygunluk testi", en: "Chi-square goodness-of-fit test" },
  "proportion-test": { tr: "Oran testi", en: "Proportion test" },
  mcnemar: { tr: "McNemar testi", en: "McNemar's test" },
  correlation: { tr: "Korelasyon analizi", en: "Correlation analysis" },
  "linear-regression": { tr: "Basit doğrusal regresyon", en: "Simple linear regression" },
  "multiple-regression": { tr: "Çoklu doğrusal regresyon", en: "Multiple linear regression" },
  "logistic-regression": { tr: "Lojistik regresyon", en: "Logistic regression" },
  "cohen-kappa": { tr: "Cohen kappa", en: "Cohen's kappa" },
  "cronbach-alpha": { tr: "Cronbach alfa", en: "Cronbach's alpha" },
  "normality-test": { tr: "Normallik testi", en: "Normality test" },
};

interface Pick {
  id: string;
  reason: string;
  alternatives: { id: string; note: string }[];
  note?: string;
}

const Q = {
  tr: {
    goal: ["Ne yapmak istiyorsunuz?", { compare: "Grupları ya da ölçümleri karşılaştırmak", relate: "İki değişken arasındaki ilişkiyi incelemek", predict: "Bir sonucu yordamak (tahmin etmek)", reliability: "Güvenirlik ya da uyum incelemek" }],
    dv: ["Bağımlı değişkeninizin türü nedir?", { continuous: "Sürekli (puan, süre, ölçek toplamı)", ordinal: "Sıralı (tek Likert maddesi, sıralama)", categorical: "Kategorik (evet-hayır, bölüm)" }],
    groups: ["Kaç grup ya da ölçüm var?", { one: "Tek grup (bilinen bir değerle karşılaştırma)", two: "İki", many: "Üç ve üzeri" }],
    design: ["Gruplar bağımsız mı?", { independent: "Bağımsız (her kişi tek grupta)", dependent: "Bağımlı (aynı kişilerden tekrarlı ölçüm)" }],
    factors: ["Kaç bağımsız değişken (faktör) var?", { one: "Bir", two: "İki (ör. cinsiyet ve yöntem)" }],
    normal: ["Veriler her grupta yaklaşık normal dağılıyor mu?", { yes: "Evet", no: "Hayır", unsure: "Emin değilim" }],
    rel: ["Değişkenlerin türü nedir?", { continuous: "İkisi de sürekli", ordinal: "En az biri sıralı", categorical: "İkisi de kategorik" }],
    outcome: ["Yordanacak değişkenin türü nedir?", { continuous: "Sürekli", binary: "İki kategorili (0/1)" }],
    predictors: ["Kaç yordayıcı (bağımsız değişken) var?", { one: "Bir", many: "Birden fazla" }],
    reliability: ["Neyi inceliyorsunuz?", { raters: "İki değerlendiricinin uyumu", scale: "Ölçeğin iç tutarlılığı" }],
  },
  en: {
    goal: ["What do you want to do?", { compare: "Compare groups or measurements", relate: "Examine the relationship between two variables", predict: "Predict an outcome", reliability: "Assess reliability or agreement" }],
    dv: ["What type is your dependent variable?", { continuous: "Continuous (score, time, scale total)", ordinal: "Ordinal (single Likert item, ranking)", categorical: "Categorical (yes-no, department)" }],
    groups: ["How many groups or measurements are there?", { one: "One group (compared with a known value)", two: "Two", many: "Three or more" }],
    design: ["Are the groups independent?", { independent: "Independent (each person in one group)", dependent: "Dependent (repeated measures on the same people)" }],
    factors: ["How many independent variables (factors)?", { one: "One", two: "Two (e.g. gender and method)" }],
    normal: ["Are the data roughly normal in each group?", { yes: "Yes", no: "No", unsure: "Not sure" }],
    rel: ["What type are the variables?", { continuous: "Both continuous", ordinal: "At least one ordinal", categorical: "Both categorical" }],
    outcome: ["What type is the outcome?", { continuous: "Continuous", binary: "Two categories (0/1)" }],
    predictors: ["How many predictors are there?", { one: "One", many: "More than one" }],
    reliability: ["What are you assessing?", { raters: "Agreement between two raters", scale: "Internal consistency of a scale" }],
  },
};

const R = {
  tr: {
    normalParam: "Bağımlı değişken sürekli ve normallik varsayımı sağlandığı için parametrik test uygundur.",
    nonParam: "Normallik varsayımı sağlanmadığı ya da veri sıralı olduğu için sıra temelli (parametrik olmayan) test uygundur.",
    unsure: "Önce normallik testini yapın. Normal dağılıyorsa birinci, dağılmıyorsa ikinci testi kullanın.",
    ifNotNormal: "Normallik sağlanmazsa",
    ifNormal: "Normallik sağlanırsa",
    welch: "Varyanslar eşit değilse araç Welch düzeltmesini kendisi önerir.",
    oneSampleWilcoxon: "Tek örneklem için ikinci kutuya test değerini her satıra yazarak Wilcoxon testini kullanabilirsiniz.",
    twoWay: "İki faktörün ana etkilerini ve ortak etkisini birlikte sınar.",
    chiGoodness: "Tek kategorik değişkenin dağılımını beklenen oranlarla karşılaştırır.",
    proportionAlt: "Değişken iki kategoriliyse",
    chiInd: "İki kategorik değişken arasındaki ilişkiyi sınar; 2×2 tablolarda Fisher kesin testi de verilir.",
    mcnemar: "Aynı kişilerde iki ölçüm arasındaki iki kategorili değişimi sınar.",
    cochran: "Üç ve daha fazla bağımlı kategorik ölçüm için Cochran Q testi gerekir (bu sitede yok); ölçüm çiftlerini McNemar testiyle karşılaştırabilirsiniz.",
    pearson: "İki sürekli ve normal dağılan değişken için Pearson r uygundur.",
    spearman: "Sıralı ya da normal dağılmayan değişkenler için Spearman rho (ya da Kendall tau) uygundur; araç üç katsayıyı birlikte verir.",
    cramer: "İki kategorik değişkenin ilişkisi ki-kare testi ve Cramér V ile incelenir.",
    simple: "Tek sürekli yordayıcıyla sürekli bir sonucu yordar.",
    multiple: "Birden fazla yordayıcının sürekli bir sonuca katkısını birlikte inceler.",
    logistic: "İki kategorili bir sonucun olasılığını yordar ve odds oranları verir.",
    kappa: "İki değerlendiricinin kategorik kararlarındaki uyumu şansı düzelterek ölçer.",
    alpha: "Maddelerin aynı yapıyı ne kadar tutarlı ölçtüğünü gösterir.",
    recommended: "Önerilen test",
    open: "Hesaplayıcıyı aç",
    also: "Ayrıca",
    start: "Soruları yanıtladıkça öneri burada görünecek.",
  },
  en: {
    normalParam: "The dependent variable is continuous and roughly normal, so a parametric test fits.",
    nonParam: "Normality does not hold or the data are ordinal, so a rank-based (nonparametric) test fits.",
    unsure: "Run a normality test first. If the data are normal use the first test, otherwise the second.",
    ifNotNormal: "If normality fails",
    ifNormal: "If normality holds",
    welch: "If variances differ, the tool recommends Welch's correction itself.",
    oneSampleWilcoxon: "For a single sample, enter the test value in every row of the second box and use the Wilcoxon test.",
    twoWay: "Tests the main effects of two factors and their interaction together.",
    chiGoodness: "Compares the distribution of one categorical variable with expected proportions.",
    proportionAlt: "If the variable has two categories",
    chiInd: "Tests the association between two categorical variables; Fisher's exact test is given for 2×2 tables.",
    mcnemar: "Tests a two-category change between two measurements on the same people.",
    cochran: "Three or more dependent categorical measurements need Cochran's Q test (not on this site); you can compare pairs of measurements with McNemar's test.",
    pearson: "For two continuous, roughly normal variables Pearson's r fits.",
    spearman: "For ordinal or non-normal variables Spearman's rho (or Kendall's tau) fits; the tool reports all three coefficients.",
    cramer: "The association between two categorical variables is tested with chi-square and Cramér's V.",
    simple: "Predicts a continuous outcome from one continuous predictor.",
    multiple: "Examines the joint contribution of several predictors to a continuous outcome.",
    logistic: "Predicts the probability of a two-category outcome and gives odds ratios.",
    kappa: "Measures chance-corrected agreement between two raters' categorical decisions.",
    alpha: "Shows how consistently the items measure the same construct.",
    recommended: "Recommended test",
    open: "Open the calculator",
    also: "Also",
    start: "The recommendation appears here as you answer the questions.",
  },
};

function recommend(a: Answers, locale: Locale): Pick | null {
  const r = R[locale];
  if (a.goal === "compare") {
    if (!a.dv || !a.groups) return null;
    if (a.groups !== "one" && !a.design) return null;
    const indep = a.design === "independent";
    if (a.dv === "categorical") {
      if (a.groups === "one") return { id: "chi-square-goodness", reason: r.chiGoodness, alternatives: [{ id: "proportion-test", note: r.proportionAlt }] };
      if (indep) return { id: "chi-square-independence", reason: r.chiInd, alternatives: [] };
      if (a.groups === "two") return { id: "mcnemar", reason: r.mcnemar, alternatives: [] };
      return { id: "mcnemar", reason: r.cochran, alternatives: [] };
    }
    if (a.dv === "continuous" && a.groups === "many" && indep && !a.factors) return null;
    if (a.dv === "continuous" && a.groups === "many" && indep && a.factors === "two")
      return { id: "two-way-anova", reason: r.twoWay, alternatives: [] };
    if (a.dv === "continuous" && !a.normal) return null;
    const param = { one: "one-sample-t-test", two: indep ? "independent-t-test" : "paired-t-test", many: indep ? "one-way-anova" : "repeated-measures-anova" }[a.groups];
    const rank = { one: "wilcoxon-signed-rank", two: indep ? "mann-whitney-u" : "wilcoxon-signed-rank", many: indep ? "kruskal-wallis" : "friedman" }[a.groups];
    const rankNote = a.groups === "one" ? r.oneSampleWilcoxon : r.ifNotNormal;
    if (a.dv === "ordinal" || a.normal === "no") return { id: rank, reason: r.nonParam, alternatives: [], note: a.groups === "one" ? r.oneSampleWilcoxon : undefined };
    if (a.normal === "unsure")
      return { id: "normality-test", reason: r.unsure, alternatives: [{ id: param, note: r.ifNormal }, { id: rank, note: rankNote }] };
    return { id: param, reason: r.normalParam, alternatives: [{ id: rank, note: rankNote }], note: param === "independent-t-test" ? r.welch : undefined };
  }
  if (a.goal === "relate") {
    if (!a.rel) return null;
    if (a.rel === "categorical") return { id: "chi-square-independence", reason: r.cramer, alternatives: [] };
    if (a.rel === "ordinal") return { id: "correlation", reason: r.spearman, alternatives: [] };
    if (!a.normal) return null;
    if (a.normal === "yes") return { id: "correlation", reason: r.pearson, alternatives: [{ id: "linear-regression", note: r.simple }] };
    return { id: "correlation", reason: r.spearman, alternatives: [] };
  }
  if (a.goal === "predict") {
    if (!a.outcome) return null;
    if (a.outcome === "binary") return { id: "logistic-regression", reason: r.logistic, alternatives: [] };
    if (!a.predictors) return null;
    return a.predictors === "one"
      ? { id: "linear-regression", reason: r.simple, alternatives: [] }
      : { id: "multiple-regression", reason: r.multiple, alternatives: [] };
  }
  if (a.goal === "reliability") {
    if (!a.reliability) return null;
    return a.reliability === "raters"
      ? { id: "cohen-kappa", reason: r.kappa, alternatives: [] }
      : { id: "cronbach-alpha", reason: r.alpha, alternatives: [] };
  }
  return null;
}

/** The questions to show for the answers given so far. */
function questions(a: Answers): (keyof Answers)[] {
  const list: (keyof Answers)[] = ["goal"];
  if (a.goal === "compare") {
    list.push("dv");
    if (a.dv) list.push("groups");
    if (a.groups && a.groups !== "one" && a.dv) list.push("design");
    if (a.dv === "continuous" && a.groups === "many" && a.design === "independent") list.push("factors");
    const needsNormal =
      a.dv === "continuous" &&
      a.groups &&
      (a.groups === "one" || a.design) &&
      !(a.groups === "many" && a.design === "independent" && a.factors !== "one");
    if (needsNormal) list.push("normal");
  }
  if (a.goal === "relate") {
    list.push("rel");
    if (a.rel === "continuous") list.push("normal");
  }
  if (a.goal === "predict") {
    list.push("outcome");
    if (a.outcome === "continuous") list.push("predictors");
  }
  if (a.goal === "reliability") list.push("reliability");
  return list;
}

export default function TestSelector({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const q = Q[locale];
  const r = R[locale];
  const [answers, setAnswers] = useState<Answers>({});
  const shown = questions(answers);
  // Only answers to questions still on screen count.
  const relevant = Object.fromEntries(shown.map((k) => [k, answers[k]])) as Answers;
  const pick = recommend(relevant, locale);
  useTrackResult(TOOL, pick ? JSON.stringify(relevant) : null);

  return (
    <ToolShell
      labels={L}
      onExample={() => setAnswers({ goal: "compare", dv: "continuous", groups: "two", design: "independent", normal: "yes" })}
      onClear={() => setAnswers({})}
      input={
        <ol className="space-y-5">
          {shown.map((key, i) => {
            const [legend, options] = q[key] as [string, Record<string, string>];
            return (
              <li key={key} className="flex gap-3">
                <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-sunken text-sm font-semibold text-ink-2">
                  {i + 1}
                </span>
                <Choice
                  legend={legend}
                  value={(answers[key] as string | undefined) ?? ""}
                  onChange={(value) => setAnswers((prev) => ({ ...prev, [key]: value }))}
                  options={Object.entries(options).map(([value, label]) => ({ value, label }))}
                />
              </li>
            );
          })}
        </ol>
      }
      output={
        pick ? (
          <Results>
            <section className="max-w-3xl rounded-lg border border-line bg-surface p-5">
              <p className="text-sm text-ink-3">{r.recommended}</p>
              <h3 className="mt-1 text-[1.6rem]">{NAMES[pick.id][locale]}</h3>
              <p className="mt-2 text-ink-2">{pick.reason}</p>
              {pick.note ? <p className="mt-2 text-sm text-ink-2">{pick.note}</p> : null}
              <Link href={toolPath(getTool(pick.id), locale)} className="btn btn-primary mt-4">
                {r.open}
                <Icon name="arrow-right" size={16} />
              </Link>
              {pick.alternatives.length > 0 ? (
                <ul className="mt-5 space-y-1.5 border-t border-line pt-4 text-sm">
                  {pick.alternatives.map((alt) => (
                    <li key={alt.id}>
                      <span className="text-ink-3">{alt.note}: </span>
                      <ToolLink id={alt.id} locale={locale}>
                        {NAMES[alt.id][locale]}
                      </ToolLink>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          </Results>
        ) : Object.keys(answers).length > 0 ? (
          <Notice>
            <p>{r.start}</p>
          </Notice>
        ) : null
      }
    />
  );
}
