import React, { type ReactNode } from 'react';
import { styled } from '@linaria/react';
import type { CladeTableData } from './types';
import { mapObject } from '~/utils/object';
import Plot from './Plot';
import useResizeObserver from '~/utils/useResizeObserver';
import { groupByKey } from '~/utils/collections';

interface Props<T extends Record<string, ReactNode> = Record<string, ReactNode>> {
  data: CladeTableData<T>;
  id: string;
  title: string;
}

const CLADE_STICKY_MARGIN = 37;

const Container = styled.div<{
  cladogramWidth: number;
}>`
  background-color: var(--clr-fg);
  padding: 2px 0;

  & :where(& > table) {
    border-collapse: collapse;
    border-spacing: 0;
    line-height: 1;
    white-space: nowrap;

    & td:has(> svg.cladogram) {
      box-sizing: content-box;
      min-width: ${props => props.cladogramWidth}px;
      padding: 0;
      vertical-align: top;

      & svg.cladogram {
          position: absolute;
          top: 0;
          left: 0;
          display: block;
          max-width: none;
      }
    }

    & thead td:not(:empty) {
      background-color: var(--clr-bg);
      border: 1px solid var(--clr-line);
      font-weight: 500;
      text-align: center;
    }

    & tbody {
      & a { text-decoration: none; }

      & tr.collapsed-row,
      & tr:has(.collapsed-row) {
        height: 6px;
        & td > *:not(svg) { display: none; }
      }

      & td {
        &.cladogram-col,
        &.name-col {
          position: sticky;
          z-index: 1;
          & .name-label {
            filter:
              drop-shadow(1px 1px var(--clr-bg))
              drop-shadow(1px -1px var(--clr-bg))
              drop-shadow(-1px -1px var(--clr-bg))
              drop-shadow(-1px 1px var(--clr-bg))
              drop-shadow(0 0 1px var(--clr-bg))
            ;
          }
        }
        &.cladogram-col { left: ${p => -p.cladogramWidth + CLADE_STICKY_MARGIN}px; }
        &.name-col { left: ${CLADE_STICKY_MARGIN}px; }
      }

      & tr {
        position: relative;

        &:nth-child(2n) {
          background: rgb(from var(--clr-txt) r g b / 0.075);
        }
      }
    }
  }
`;

const CLADE_NODE_DISTANCE = 7;

const CladeTable = <T extends Record<string, ReactNode> = Record<string, ReactNode>>(
  props: Props<T>
) => {
  const { data } = props;
  const opts = {
    contentEditable: false,
    defaultRowHeight: 20,
  };
  const svgId = React.useId();

  const treeDepth = Math.max(...Object.values(data.nodes).map(node => node.depth));
  const vizWidth = (treeDepth + 0.5) * CLADE_NODE_DISTANCE;
  const leafCount = Math.max(...Object.values(data.nodes).map(node => node.leafCount));

  const [vizHeight, setVizHeight] = React.useState(leafCount * opts.defaultRowHeight || 0);
  const [rowCenters, setRowCenters] = React.useState<number[]>([]);

  const { parsedNodes, parsedEdges } = React.useMemo(() => {
    const edgesBySource = groupByKey(Object.values(data.edges), 'source');
    const nodeYLevels: Record<number, number> = {};
    const parsedNodes = mapObject(data.nodes, (nodeId, node) => {
      nodeYLevels[node.depth] ||= 0;
      nodeYLevels[node.depth]++;

      let y = (nodeYLevels[node.depth] - 0.5) * opts.defaultRowHeight;
      if (node.leafCount === 1) y = rowCenters[nodeYLevels[node.depth] - 1] ?? y;

      const x = treeDepth * CLADE_NODE_DISTANCE;
      const outgoingEdges = edgesBySource[nodeId];

      return [nodeId, { ...node, x, y, outgoingEdges }] as const;
    });

    // Assign y coordinate for parent nodes.
    Object.values(parsedNodes)
      .filter(node => node.depth > 1)
      .toSorted((a, b) => a.depth - b.depth)
      .forEach(node => {
        const outgoingYs = node.outgoingEdges.map(edge => parsedNodes[edge.target].y);

        parsedNodes[node.id] = {
          ...node,
          x: (treeDepth - node.depth + 0.5) * CLADE_NODE_DISTANCE,
          y: (Math.max(...outgoingYs) + Math.min(...outgoingYs)) / 2,
        };
      });

    return { parsedNodes, parsedEdges: data.edges };
  }, [data.edges, data.nodes, opts.defaultRowHeight, rowCenters, treeDepth]);

  const leafNodes = Object.values(parsedNodes).filter(node => node.depth === 1);

  const handleTbodyResize = React.useCallback<ResizeObserverCallback>(entries => {
    if (!entries?.length) return;

    const [{ target: tbody }] = entries;
    const trows = tbody.querySelectorAll('tr');
    const tbodyRect = tbody.getBoundingClientRect();

    const centers = Array.from(trows).map(tr => {
      const r = tr.getBoundingClientRect();
      return r.top - tbodyRect.top + r.height / 2;
    });
    setRowCenters(prevCenters => {
      const isDirty =
        prevCenters.length !== centers.length ||
        prevCenters.some((center, i) => center !== centers[i]);

      return isDirty ? centers : prevCenters;
    });

    setVizHeight(tbodyRect.height);
  }, []);
  const tbodyRef = useResizeObserver<HTMLTableSectionElement>(handleTbodyResize);

  if (leafNodes.length < 2) return 'No data to render.';
  return (
    <Container cladogramWidth={vizWidth} id={props.id}>
      <table contentEditable={opts.contentEditable}>
        {/* TODO: <caption>{props.title}</caption> */}
        <thead>
          <tr>
            <td />
            {data.columns.map(col => (
              <td key={col.key}>{col.label || col.key}</td>
            ))}
          </tr>
        </thead>
        <tbody ref={tbodyRef}>
          <tr>
            <td rowSpan={leafCount} className="cladogram-col">
              <svg
                className="cladogram"
                id={svgId}
                width={vizWidth}
                viewBox={`0 0 ${vizWidth} ${vizHeight}`}
              >
                <Plot parsedNodes={parsedNodes} parsedEdges={parsedEdges} />
              </svg>
            </td>
            {data.columns.map((col, colIndex) => (
              <td key={col.key} className={colIndex ? '' : 'name-col'}>
                {col.onRender ? (
                  col.onRender(leafNodes[0])
                ) : (
                  <div>{leafNodes[0].data?.[col.key]}</div>
                )}
              </td>
            ))}
          </tr>
          {leafNodes.slice(1).map(node => (
            <tr key={node.id}>
              {data.columns.map((col, colIndex) => (
                <td key={col.key} className={colIndex ? '' : 'name-col'}>
                  {col.onRender ? col.onRender(node) : <div>{node.data?.[col.key]}</div>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Container>
  );
};

export default React.memo(CladeTable) as typeof CladeTable;
