import { styled } from '@linaria/react';
import InlineIcon from './InlineIcon';
import { MORPHOLOGY_CATEGORIES, type MorphologyCategory } from './utils/data-synthesis';
import { useMemo } from 'react';
import { parseCsv } from '../../utils/csv';
import { tally } from '~/utils/collections';
import { filterObject, objectEntries, objectKeys } from '~/utils/object';
import type useDiagnosticFeaturesFilters from './useDiagnosticFeaturesFilters';
import { COLUMN_LABELS, ICON_TO_TAG } from './utils/column-rendering';

const Styles = styled.details`
  & summary {
    list-style: revert;
  }

  & .filters {
    display: flex;
     gap: 1rem;
    overflow: auto;

    & .characteristic {
      border: 1px solid;
      display: flex;
       flex-direction: column;
       gap: 0.25rem;
      white-space: nowrap;
      min-width: fit-content;

      & legend {
        font-weight: 450;
      }

      & .option {
        border: 1px solid;
        border-radius: var(--msr-radius);
        filter: grayscale(1);
        transition: filter 0.15s;
        width: max-content;

        &:hover {
          color: var(--clr-focus);
          filter: none;
        }

        & .count {
          font-size: 0.75em;
          font-weight: 100;

          &::before { content: '('; }
          &::after { content: ')'; }
        }

        & > * {
          display: flex;
           align-items: center;
           gap: 0.25rem;
        }

        &.active {
          border-color: var(--clr-focus);
          filter: brightness(1.05);
        }
      }
    }
  }
`;

type Props = {
  csv: string;
} & Pick<ReturnType<typeof useDiagnosticFeaturesFilters>, 'handleToggle' | 'toggles'>;

const DiagnosticFeaturesFiltersForm = ({ csv, handleToggle, toggles }: Props) => {
  const filterOptions = useMemo(() => {
    const [headers, ...rows] = parseCsv(csv);

    const categoriesThatHaveSomeSelected = new Set(
      objectKeys(filterObject(toggles)).map(key => key.split(':')[0] as MorphologyCategory)
    );
    const filteredRows = rows.filter(row =>
      row.every((colValues, i) => {
        const colHeader = headers[i] as MorphologyCategory;

        if (!categoriesThatHaveSomeSelected.has(colHeader)) return true;
        else return colValues.split(', ').some(v => toggles[`${colHeader}:${v}`]);
      })
    );

    return MORPHOLOGY_CATEGORIES.map(morphoCat => {
      const catIndex = headers.indexOf(morphoCat);
      const values = filteredRows
        .map(row => row[catIndex].split(', '))
        .flat()
        .filter(Boolean);
      const tallies = tally(values);

      rows
        .map(row => row[catIndex].split(', '))
        .flat()
        .filter(Boolean)
        .filter((val, i, arr) => arr.indexOf(val) === i)
        .forEach(val => (tallies[val] ||= 0));

      return { key: morphoCat, tallies };
    });
  }, [csv, toggles]);

  return (
    <Styles>
      <summary>Filters</summary>
      <div className="filters">
        {filterOptions.map(({ key, tallies }) => (
          <fieldset className="characteristic" key={key}>
            <legend>{COLUMN_LABELS[key]}</legend>
            {objectEntries(tallies).map(([optKey, count]) => (
              <button
                id={`${key}-${optKey}`}
                className={`option ${toggles[`${key}:${optKey}`] ? 'active' : ''}`}
                key={optKey}
                onClick={() => handleToggle(`${key}:${optKey}`)}
              >
                <span>
                  <InlineIcon
                    path={`/assets/mycoicons/${ICON_TO_TAG[`${key}:${optKey}`]}.png`}
                    altText={optKey}
                  />{' '}
                  {optKey} <span className="count">{count}</span>
                </span>
              </button>
            ))}
          </fieldset>
        ))}
      </div>
    </Styles>
  );
};

export default DiagnosticFeaturesFiltersForm;
