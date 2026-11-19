"use client";

import { useMemo, useState } from "react";
import { BoxPlot } from "@/components/charts/BoxPlot";
import { AlphaChoice, OptionsRow, type AlphaText } from "@/components/tools/kit/fields";
import { emptyGroups, GroupsInput, isGroupsEmpty, useGroups, type GroupsState } from "@/components/tools/kit/groups";
import { useTrackResult } from "@/components/tools/kit/hooks";
import { kitLabels } from "@/components/tools/kit/labels";
import { ApaBox, KeyFigures, Notice, ResultTable, Results, ToolShell, Verdict } from "@/components/tools/kit/results";
import { apa, apaP, it, joinApa, type ApaText } from "@/lib/apa";
import { fmtInt, fmtP, fmtUnit } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { kruskalWallis, type KruskalWallis as Result } from "@/lib/stats/nonparametric";
import { alphaOf, f2, PairwiseTable, pairwiseSentence, type ToolProps } from "./shared";

const TOOL = "kruskal-wallis";

const T = {
  tr: {
    names: ["Lise", "Lisans", "Lisansüstü"],
    example: ["4 6 3 5 7 4 2 5 6 3", "6 8 5 7 9 6 7 5 8", "8 9 7 10 9 8 6 10 9 7 8"],
    ranks: "Sıra ortalamaları",
    stats: "Kruskal-Wallis H testi",
    median: "Medyan",
    meanRank: "Sıra ortalaması",
    pairs: "İkili karşılaştırmalar (Dunn testi, Bonferroni düzeltmeli)",
    diff: "Sıra ort. farkı",
    pairsNote: "Fark = (I) − (J) sıra ortalaması. p-değerleri Bonferroni yöntemiyle düzeltilmiştir; vurgulu satırlar anlamlıdır.",
    statsNote: "H eşit değerler için düzeltilmiştir. ε² = H / (N − 1).",
    method: "Bonferroni düzeltmeli Dunn testi",
    figure: "Grupların dağılımı",
    figureDesc: "Grupların kutu grafikleri",
    boxNames: { median: "Medyan", mean: "Ortalama", whiskers: "Bıyıklar" },
    dv: "Puan",
    need: "En az iki grup ve her grupta en az iki değer gerekli.",
    verdict: (sig: boolean) => (sig ? "En az bir grubun dağılımı diğerlerinden farklıdır." : "Gruplar arasındaki farklar tesadüfle açıklanabilir."),
  },
  en: {
    names: ["High school", "Bachelor's", "Graduate"],
    example: ["4 6 3 5 7 4 2 5 6 3", "6 8 5 7 9 6 7 5 8", "8 9 7 10 9 8 6 10 9 7 8"],
    ranks: "Mean ranks",
    stats: "Kruskal-Wallis H test",
    median: "Median",
    meanRank: "Mean rank",
    pairs: "Pairwise comparisons (Dunn's test, Bonferroni-corrected)",
    diff: "Mean rank diff.",
    pairsNote: "Difference = (I) − (J) mean rank. p-values are Bonferroni-adjusted; highlighted rows are significant.",
    statsNote: "H is corrected for ties. ε² = H / (N − 1).",
    method: "Dunn's test with Bonferroni correction",
    figure: "Distribution of the groups",
    figureDesc: "Box plots of the groups",
    boxNames: { median: "Median", mean: "Mean", whiskers: "Whiskers" },
    dv: "Score",
    need: "At least two groups with at least two values each are needed.",
    verdict: (sig: boolean) => (sig ? "At least one group's distribution differs from the others." : "The differences between the groups could be due to chance."),
  },
};

function report(r: Result, names: string[], alpha: number, locale: Locale): ApaText {
  const sig = r.p < alpha;
  const stat = apa`${it("H")}(${r.df}) = ${f2(r.H, locale)}, ${apaP(r.p, locale)}, ε² = ${fmtUnit(r.epsilonSquared, locale, 2)}`;
  const main =
    locale === "tr"
      ? apa`Kruskal-Wallis H testi sonucuna göre gruplar arasında ${sig ? "anlamlı bir fark vardır" : "anlamlı bir fark bulunmamıştır"}, ${stat}.`
      : apa`A Kruskal-Wallis H test showed ${sig ? "a significant difference" : "no significant difference"} between the groups, ${stat}.`;
  return sig ? joinApa([main, pairwiseSentence(r.dunn, names, alpha, T[locale].method, locale)]) : main;
}

export default function KruskalWallis({ locale }: ToolProps) {
  const L = kitLabels(locale);
  const t = T[locale];
  const [state, setState] = useState<GroupsState>(() => emptyGroups(L));
  const [alphaText, setAlphaText] = useState<AlphaText>("0.05");
  const data = useGroups(state, L);
  const alpha = alphaOf(alphaText);

  const analysis = useMemo(() => {
    if (isGroupsEmpty(state)) return { kind: "empty" as const };
    const used = data.values.map((v, i) => ({ v, name: data.names[i] })).filter((g) => g.v.length > 0);
    if (used.length < 2 || used.some((g) => g.v.length < 2)) return { kind: "error" as const, message: t.need };
    const r = kruskalWallis(used.map((g) => g.v));
    if (!Number.isFinite(r.H)) return { kind: "error" as const, message: L.noVariance };
    return { kind: "ok" as const, r, names: used.map((g) => g.name), values: used.map((g) => g.v) };
  }, [state, data, t, L]);

  useTrackResult(TOOL, analysis.kind === "ok" ? JSON.stringify([state, alphaText]) : null);

  let output = null;
  if (analysis.kind === "error") output = <Notice tone="error">{analysis.message}</Notice>;
  if (analysis.kind === "ok") {
    const { r, names, values } = analysis;
    const sig = r.p < alpha;
    output = (
      <Results>
        <div className="space-y-4">
          <KeyFigures
            items={[
              { label: <><i>H</i>({r.df})</>, value: f2(r.H, locale) },
              { label: <i>p</i>, value: fmtP(r.p, locale), mark: sig },
              { label: "ε²", value: fmtUnit(r.epsilonSquared, locale, 3) },
              { label: <i>N</i>, value: fmtInt(r.n, locale) },
            ]}
          />
          <Verdict significant={sig} labels={L}>
            {t.verdict(sig)}
          </Verdict>
        </div>
        <ApaBox text={report(r, names, alpha, locale)} labels={L} toolId={TOOL} />
        <ResultTable
          number={1}
          title={t.ranks}
          labels={L}
          toolId={TOOL}
          head={["", <i key="n">n</i>, t.median, t.meanRank]}
          rows={r.groups.map((g, i) => ({ cells: [names[i], fmtInt(g.n, locale), f2(g.median, locale), f2(g.meanRank, locale)] }))}
        />
        <ResultTable
          number={2}
          title={t.stats}
          labels={L}
          toolId={TOOL}
          head={[<i key="H">H</i>, <i key="df">{locale === "tr" ? "sd" : "df"}</i>, <i key="p">p</i>, "ε²"]}
          rows={[{ cells: [f2(r.H, locale), String(r.df), fmtP(r.p, locale), fmtUnit(r.epsilonSquared, locale, 3)] }]}
          note={t.statsNote}
        />
        <PairwiseTable
          number={3}
          title={t.pairs}
          pairs={r.dunn}
          names={names}
          alpha={alpha}
          statistic="z"
          labels={L}
          toolId={TOOL}
          locale={locale}
          level={1 - alpha}
          diffLabel={t.diff}
          note={t.pairsNote}
        />
        <BoxPlot
          number={1}
          title={t.figure}
          description={t.figureDesc}
          labels={L}
          toolId={TOOL}
          fileName="kruskal-wallis"
          locale={locale}
          groups={names.map((name, i) => ({ name, values: values[i] }))}
          yTitle={t.dv}
          names={t.boxNames}
        />
      </Results>
    );
  }

  return (
    <ToolShell
      labels={L}
      onExample={() => setState({ mode: "boxes", columns: "", groups: t.names.map((name, i) => ({ name, text: t.example[i] })) })}
      onClear={() => setState(emptyGroups(L))}
      input={
        <>
          <GroupsInput state={state} onChange={setState} data={data} labels={L} />
          <OptionsRow>
            <AlphaChoice value={alphaText} onChange={setAlphaText} labels={L} locale={locale} />
          </OptionsRow>
        </>
      }
      output={output}
    />
  );
}
