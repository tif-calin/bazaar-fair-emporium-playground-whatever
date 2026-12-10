import React from 'react';
import CladeTable from '..';
import { parseNewick } from '../../../utils/newick';
import parseNewickNodeForCladeTable from '../utils/parseNewickNodeForCladeTable';
import { parseCsv } from '../../../utils/csv';
import { keyByFunction, notEmpty } from '~/utils/collections';
import { styled } from '@linaria/react';
import type { CladeTableData } from '../types';

const ScrollContainer = styled.div`
  display: flex;
  overflow-y: hidden;
  padding: 2px 0;

  // TODO: better dark mode solution. Maybe an option in Settings
  --clr-bg: var(--color-offwhite);
  --clr-fg: var(--color-white);
  --clr-txt: var(--color-offblack);
  --clr-line: var(--color-black);

  background-color: var(--clr-bg);
  color: var(--clr-txt);
`;

type Props = {
  /**
   * The expectation is that the first column is the identifier.
   */
  csv: string;
  /**
   * Node labels are expected to serve as the identifier for the csv.
   */
  newick: string;
  options?: Partial<{
    /**
     * By default, every header in the csv is rendered as a regular string cell. If you want to
     * ignore some headers and only use the columns that were predefined, set this to `true`.
     *
     * @default false
     */
    onlyRenderPredefinedColumns?: boolean;
  }>;
  /**
   * By default columns defined by the csv are rendered as simple strings. If you want them
   * rendered in a more complex way, define them here.
   */
  predefinedColumns?: CladeTableData['columns'];
  /** Important for a11y */
  vizId: string;
};

/**
 * This is meant to be an alternative API for the `CladeTable` component that builds a CladeTable
 * from just a newick string and a csv string.
 */
const FromNewickAndCsv = ({ csv, newick, vizId, predefinedColumns, options }: Props) => {
  const opts = {
    onlyRenderPredefinedColumns: false,
    ...options,
  };

  const data = React.useMemo(() => {
    if (!newick) return { columns: [], nodes: {}, edges: {} };

    const newickNode = parseNewick(newick);
    const [_rootId, { nodes, edges }] = parseNewickNodeForCladeTable(newickNode);
    const [header = [], ...rows] = parseCsv(csv);

    const nodeLookup = keyByFunction(Object.values(nodes), node => node.label || '');

    if (header?.length && rows?.length) {
      rows.forEach(row => {
        const nodeId = row[0];

        row.slice(1).forEach((value, j) => {
          const node = nodeLookup[nodeId];
          if (!node) return;
          node.data = { [header[j + 1]]: value, ...node.data };
        });
      });
    }

    const predefinedColumnsLookup = keyByFunction(predefinedColumns || [], column => column.key);
    const columns = header
      .slice(1)
      .map(key => {
        const possibleMatch = predefinedColumnsLookup[key];

        if (opts.onlyRenderPredefinedColumns && !possibleMatch) return null;

        return { ...possibleMatch, key, label: possibleMatch?.label || key };
      })
      .filter(notEmpty);

    return { columns, nodes, edges };
  }, [csv, newick, opts.onlyRenderPredefinedColumns, predefinedColumns]);

  const nodeCount = Object.keys(data?.nodes).length;
  if (!nodeCount) return <span key="empty">No data to render</span>;
  return (
    <ScrollContainer>
      <CladeTable key={`${vizId}-${nodeCount}`} title="example" id={vizId} data={data} />
    </ScrollContainer>
  );
};

export default React.memo(FromNewickAndCsv) as typeof FromNewickAndCsv;
