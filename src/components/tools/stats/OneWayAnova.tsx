"use client";

import { useMemo, useState } from "react";
import { MeansPlot } from "@/components/charts/MeansPlot";
import { AlphaChoice, Choice, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { emptyGroups, GroupsInput, isGroupsEmpty, useGroups, type GroupsState } from "@/components/tools/kit/groups";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, fmtDf, it, joinApa, magnitudeWord, symbols, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { oneWayAnova, type OneWayAnova as Result, type Pairwise } from "@/lib/stats/anova";
import { magnitudeOfEta2 } from "@/lib/stats/effect";
import { alphaOf, ciText, f2, levelText, NormalityHint, PairwiseTable, pairwiseSentence, type ToolProps } from "./shared";

const TOOL = "one-way-anova";

type PostHoc = "auto" | "tukey" | "gamesHowell" | "bonferroni";

const T = {
  tr: {
    names: ["Düz anlatım", "Soru-cevap", "Proje temelli"],
    example: [
      "68 72 65 74 70 63 77 69 71 66 73 67",
      "74 78 71 80 76 69 82 75 77 72 79 73",
      "81 85 77 88 83 76 90 82 84 79 86 80",
    ],
    postHoc: "Çoklu karşılaştırma",
    methods: { auto: "Otomatik", tukey: "Tukey HSD", gamesHowell: "Games-Howell", bonferroni: "Bonferroni" },
    methodSentence: { tukey: "Tukey HSD testi", gamesHowell: "Games-Howell testi", bonferroni: "Bonferroni düzeltmeli karşılaştırmalar" },
    stats: "Grup istatistikleri",
    anova: "Tek yönlü varyans analizi (ANOVA)",
    source: "Varyans kaynağı",
    between: "Gruplar arası",
    within: "Gruplar içi",
    total: "Toplam",
    ss: "KT",
    ms: "KO",
    homogeneity: "Varyans homojenliği ve Welch testi",
    levene: "Levene testi",
    welch: "Welch ANOVA",
    pairs: (m: string) => `Çoklu karşılaştırmalar (${m})`,
    diff: "Fark",
    anovaNote: "KT = kareler toplamı, KO = kareler ortalaması.",
    homNote: (useWelch: boolean) =>
      useWelch
        ? "Levene testi anlamlı: varyanslar homojen değil. Welch F ve Games-Howell sonuçlarını raporlayın."
        : "Levene testi anlamlı değil: varyanslar homojen kabul edilir. Klasik F ve Tukey HSD sonuçlarını raporlayın.",
    pairsNote: "Fark = (I) − (J). Vurgulu satırlar anlamlı farkları gösterir; p-değerleri çoklu karşılaştırma için düzeltilmiştir.",
    figure: "Grup ortalamaları ve güven aralıkları",
    figureDesc: "Her grubun ortalaması ve güven aralığı",
    meanLabel: "Ortalama",
    dv: "Puan",
    alternativeTool: "Kruskal-Wallis testi",
    needGroups: "En az iki grup ve her grupta en az iki değer gerekli.",
    verdict: (sig: boolean) => (sig ? "En az bir grubun ortalaması diğerlerinden farklıdır." : "Grup ortalamaları arasındaki farklar tesadüfle açıklanabilir."),
  },
  en: {
    names: ["Lecture", "Discussion", "Project-based"],
    example: [
      "68 72 65 74 70 63 77 69 71 66 73 67",
      "74 78 71 80 76 69 82 75 77 72 79 73",
      "81 85 77 88 83 76 90 82 84 79 86 80",
    ],
    postHoc: "Post hoc test",
    methods: { auto: "Automatic", tukey: "Tukey HSD", gamesHowell: "Games-Howell", bonferroni: "Bonferroni" },
    methodSentence: { tukey: "Tukey's HSD", gamesHowell: "The Games-Howell test", bonferroni: "Bonferroni-corrected comparisons" },
    stats: "Group statistics",
    anova: "One-way analysis of variance (ANOVA)",
    source: "Source",
    between: "Between groups",
    within: "Within groups",
    total: "Total",
    ss: "SS",
    ms: "MS",
    homogeneity: "Homogeneity of variance and Welch's test",
    levene: "Levene's test",
    welch: "Welch's ANOVA",
    pairs: (m: string) => `Multiple comparisons (${m})`,
    diff: "Difference",
    anovaNote: "SS = sum of squares, MS = mean square.",
    homNote: (useWelch: boolean) =>
      useWelch
        ? "Levene's test is significant: variances are not homogeneous. Report Welch's F and the Games-Howell results."
        : "Levene's test is not significant: variances can be treated as homogeneous. Report the classic F and Tukey's HSD.",
    pairsNote: "Difference = (I) − (J). Highlighted rows are significant; p-values are adjusted for multiple comparisons.",
    figure: "Group means with confidence intervals",
    figureDesc: "Mean and confidence interval of each group",
    meanLabel: "Mean",
    dv: "Score",
    alternativeTool: "Kruskal-Wallis test",
    needGroups: "At least two groups with at least two values each are needed.",
    verdict: (sig: boolean) => (sig ? "At least one group mean differs from the others." : "The differences between the group means could be due to chance."),
  },
};

function report(r: Result, names: string[], useWelch: boolean, pairs: Pairwise[], method: string, alpha: number, locale: Locale): ApaText {
  const sig = (useWelch ? r.welch.p : r.p) < alpha;
  const effect = apa`η² = ${fmtUnit(r.etaSquared, locale, 2)}`;
  const stat = useWelch
    ? apa`Welch ${it("F")}(${fmtDf(r.welch.df1, locale)}, ${fmtDf(r.welch.df2, locale)}) = ${f2(r.welch.F, locale)}, ${apaP(r.welch.p, locale)}, ${effect}`
    : apa`${it("F")}(${r.dfBetween}, ${r.dfWithin}) = ${f2(r.F, locale)}, ${apaP(r.p, locale)}, ${effect}`;
  const intro =
    locale === "tr"
      ? useWelch
        ? "Varyanslar homojen olmadığından Welch testi kullanılmıştır. "
        : ""
      : useWelch
        ? "Because variances were not homogeneous, Welch's test was used. "
        : "";
  const main =
    locale === "tr"
      ? sig
        ? apa`${intro}Gruplar arasında anlamlı bir fark vardır, ${stat}.`
        : apa`${intro}Gruplar arasında anlamlı bir fark bulunmamıştır, ${stat}.`
      : sig
        ? apa`${intro}There was a significant difference between the groups, ${stat}.`
        : apa`${intro}There was no significant difference between the groups, ${stat}.`;
  return sig ? joinApa([main, pairwiseSentence(pairs, names, alpha, method, locale)]) : main;
}

export default function OneWayAnova({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const S = symbols(locale);
  const [state, setState] = useState<GroupsState>(() => emptyGroups(L));
  const [postHoc, setPostHoc] = useState<PostHoc>("auto");
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const data = useGroups(state, L);
  const alpha = alphaOf(alphaText);
  const level = 1 - alpha;

  const analysis = useMemo(() => {
    if (isGroupsEmpty(state)) return { kind: "empty" as const };
    const used = data.values.map((v, i) => ({ v, name: data.names[i] })).filter((g) => g.v.length > 0);
    if (used.length < 2 || used.some((g) => g.v.length < 2)) return { kind: "error" as const, message: t.needGroups };
    const r = oneWayAnova(used.map((g) => g.v), level);
    if (!(r.msWithin > 0)) return { kind: "error" as const, message: L.noVariance };
    return { kind: "ok" as const, r, names: used.map((g) => g.name), values: used.map((g) => g.v) };
  }, [state, data, level, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([state, postHoc, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, names, values } = analysis;
    const useWelch = r.levene.p < 0.05;
    const method: Exclude<PostHoc, "auto"> = postHoc === "auto" ? (useWelch ? "gamesHowell" : "tukey") : postHoc;
    const pairs = method === "tukey" ? r.tukey : method === "gamesHowell" ? r.gamesHowell : r.bonferroni;
    const F = useWelch ? r.welch.F : r.F;
    const p = useWelch ? r.welch.p : r.p;
    const sig = p < alpha;
    const lv = levelText(level, locale);
    const dfLabel = locale === "tr" ? "sd" : "df";
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              {
                label: (
                  <>
                    {useWelch ? "Welch " : ""}
                    <i>F</i>({useWelch ? `${fmtDf(r.welch.df1, locale)}, ${fmtDf(r.welch.df2, locale)}` : `${r.dfBetween}, ${r.dfWithin}`})
                  </>
                ),
                value: f2(F, locale),
              },
              { label: <i>p</i>, value: fmtP(p, locale), mark: sig },
              { label: "η²", value: fmtUnit(r.etaSquared, locale, 3), hint: magnitudeWord(magnitudeOfEta2(r.etaSquared), locale) },
              { label: "ω²", value: fmtUnit(r.omegaSquared, locale, 3) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, names, useWelch, pairs, t.methodSentence[method], alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, <i key="m">{S.M}</i>, <i key="s">{S.SD}</i>, <i key="e">{S.SE}</i>, `${lv} ${S.CI}`]}
          rows={r.groups.map((g, i) => ({
            cells: [names[i], fmtInt(g.n, locale), f2(g.mean, locale), f2(g.sd, locale), f2(g.se, locale), ciText(f2(g.ciLower, locale), f2(g.ciUpper, locale), locale)],
          }))}
        />
        <ResultTable
          number={2}
          title={t.anova}
          labels={L}
          toolId={TOOL}
          head={[t.source, <i key="ss">{t.ss}</i>, <i key="df">{dfLabel}</i>, <i key="ms">{t.ms}</i>, <i key="F">F</i>, <i key="p">p</i>, "η²"]}
          rows={[
            { cells: [t.between, f2(r.ssBetween, locale), String(r.dfBetween), f2(r.msBetween, locale), f2(r.F, locale), fmtP(r.p, locale), fmtUnit(r.etaSquared, locale, 3)] },
            { cells: [t.within, f2(r.ssWithin, locale), String(r.dfWithin), f2(r.msWithin, locale), "", "", ""] },
            { cells: [t.total, f2(r.ssTotal, locale), String(r.n - 1), "", "", "", ""], rule: true },
          ]}
          note={t.anovaNote}
        />
        <ResultTable
          number={3}
          title={t.homogeneity}
          labels={L}
          toolId={TOOL}
          head={["", <i key="F">F</i>, <i key="d1">{dfLabel}₁</i>, <i key="d2">{dfLabel}₂</i>, <i key="p">p</i>]}
          rows={[
            { cells: [t.levene, f2(r.levene.F, locale), String(r.levene.df1), String(r.levene.df2), fmtP(r.levene.p, locale)] },
            { highlight: useWelch, cells: [t.welch, f2(r.welch.F, locale), fmtDf(r.welch.df1, locale), fmtDf(r.welch.df2, locale), fmtP(r.welch.p, locale)] },
          ]}
          note={t.homNote(useWelch)}
        />
        <PairwiseTable
          number={4}
          title={t.pairs(t.methods[method])}
          pairs={pairs}
          names={names}
          alpha={alpha}
          statistic={method === "bonferroni" ? "t" : "q"}
          labels={L}
          toolId={TOOL}
          locale={locale}
          level={level}
          diffLabel={t.diff}
          note={t.pairsNote}
        />
        <MeansPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="one-way-anova-means"
          locale={locale}
          yTitle={t.dv}
          ciLabel={`${lv} ${S.CI}`}
          meanLabel={t.meanLabel}
          items={r.groups.map((g, i) => ({ name: names[i], mean: g.mean, lower: g.ciLower, upper: g.ciUpper, n: g.n }))}
        />
        <NormalityHint
          groups={names.map((name, i) => ({ name, values: values[i] }))}
          alternativeId="kruskal-wallis"
          alternativeName={t.alternativeTool}
          locale={locale}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() =>
        setState({ mode: "boxes", columns: "", groups: t.names.map((name, i) => ({ name, text: t.example[i] })) })
      }
      onClear={() => setState(emptyGroups(L))}
      input={
        <>
          <GroupsInput state={state} onChange={setState} data={data} labels={L} />
          <OptionsRow>
            <Choice
              legend={t.postHoc}
              value={postHoc}
              onChange={setPostHoc}
              options={(["auto", "tukey", "gamesHowell", "bonferroni"] as const).map((m) => ({ value: m, label: t.methods[m] }))}
            />
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}
