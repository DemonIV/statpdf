"use client";

import { useDeferredValue, useMemo } from "react";
import { Icon } from "@/components/ui/Icon";
import { parseNumbers, parseTable, type ParsedNumbers, type ParsedTable } from "@/lib/parse";
import { Choice, GroupField, TableField } from "./fields";
import type { KitLabels } from "./labels";

// Input for three or more independent groups: either one box per group or a
// block of columns pasted from a spreadsheet.

export interface GroupDraft {
  name: string;
  text: string;
}

export interface GroupsState {
  mode: "boxes" | "columns";
  groups: GroupDraft[];
  columns: string;
}

export interface GroupsData {
  names: string[];
  values: number[][];
  /** Parse result of each box (boxes mode). */
  parsed: ParsedNumbers[];
  /** Parse result of the pasted block (columns mode). */
  table: ParsedTable | null;
}

export function emptyGroups(labels: KitLabels, count = 3): GroupsState {
  return {
    mode: "boxes",
    groups: Array.from({ length: count }, (_, i) => ({ name: labels.group(i + 1), text: "" })),
    columns: "",
  };
}

export function isGroupsEmpty(state: GroupsState): boolean {
  return state.mode === "columns" ? state.columns.trim() === "" : state.groups.every((g) => g.text.trim() === "");
}

export function useGroups(state: GroupsState, labels: KitLabels): GroupsData {
  const deferred = useDeferredValue(state);
  return useMemo(() => {
    if (deferred.mode === "columns") {
      const table = parseTable(deferred.columns, { listwise: false });
      const names = table.columns.map((_, i) => table.headers[i]?.trim() || labels.group(i + 1));
      return { names, values: table.columns, parsed: [], table };
    }
    const parsed = deferred.groups.map((g) => parseNumbers(g.text));
    return {
      names: deferred.groups.map((g, i) => g.name.trim() || labels.group(i + 1)),
      values: parsed.map((p) => p.values),
      parsed,
      table: null,
    };
  }, [deferred, labels]);
}

const EMPTY: ParsedNumbers = { values: [], invalid: [] };

export function GroupsInput({
  state,
  onChange,
  data,
  labels,
  min = 2,
  max = 10,
}: {
  state: GroupsState;
  onChange: (state: GroupsState) => void;
  data: GroupsData;
  labels: KitLabels;
  min?: number;
  max?: number;
}) {
  const setGroup = (index: number, patch: Partial<GroupDraft>) =>
    onChange({ ...state, groups: state.groups.map((g, i) => (i === index ? { ...g, ...patch } : g)) });

  return (
    <div>
      <Choice
        legend={labels.mode}
        value={state.mode}
        onChange={(mode) => onChange({ ...state, mode })}
        options={[
          { value: "boxes", label: labels.separateBoxes },
          { value: "columns", label: labels.pasteColumns },
        ]}
        className="mb-4"
      />
      {state.mode === "columns" ? (
        <TableField
          label={labels.pasteColumns}
          value={state.columns}
          onChange={(columns) => onChange({ ...state, columns })}
          table={data.table ?? { headers: [], columns: [], rowCount: 0, skippedRows: 0 }}
          labels={labels}
          hint={labels.columnsHint}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {state.groups.map((group, i) => (
              <GroupField
                key={i}
                index={i + 1}
                name={group.name}
                onName={(name) => setGroup(i, { name })}
                value={group.text}
                onChange={(text) => setGroup(i, { text })}
                parsed={data.parsed[i] ?? EMPTY}
                labels={labels}
                rows={6}
                onRemove={
                  state.groups.length > min
                    ? () => onChange({ ...state, groups: state.groups.filter((_, k) => k !== i) })
                    : undefined
                }
              />
            ))}
          </div>
          {state.groups.length < max ? (
            <button
              type="button"
              className="btn btn-quiet btn-sm mt-3"
              onClick={() =>
                onChange({
                  ...state,
                  groups: [...state.groups, { name: labels.group(state.groups.length + 1), text: "" }],
                })
              }
            >
              <Icon name="plus" size={16} />
              {labels.addGroup}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
