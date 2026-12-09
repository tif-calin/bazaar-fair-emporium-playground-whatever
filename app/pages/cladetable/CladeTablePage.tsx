import { styled } from '@linaria/react';
import { memo } from 'react';
import ToolBar from './components/ToolBar';
import LocalShroomKey from './implementations/LocalShroomKey';
import { objectEntries } from '~/utils/object';
import SpeciesRelativesSnapshot from './implementations/SpeciesRelativesSnapshot';
import useQueryParamState from '~/utils/useQueryParamState';

const bgSvg = btoa(`<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500">
  <filter id="noise" x="0" y="0">
    <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="5" stitchTiles="stitch"/>
    <feBlend mode="screen"/>
  </filter>
  <filter id="noise2" x="0" y="0">
    <feTurbulence type="fractalNoise" baseFrequency="0.15" numOctaves="2" stitchTiles="stitch"/>
    <feBlend mode="screen"/>
  </filter>
  <rect width="500" fill="var(--clr-bg)" height="500" filter="url(#noise)" opacity="0.45"/>
  <rect width="500" fill="var(--clr-bg)" height="500" filter="url(#noise2)" opacity="0.1"/>
</svg>`);

const Page = styled.div`
  --clr-focus: var(--oc-orange-4);
  --msr-radius: 0.15rem;
  --msr-input-height: 28px;

  background-image: url("data:image/svg+xml;base64,${bgSvg}");
  background-repeat: repeat;
  display: flex;
   align-items: center;
   flex-direction: column;
   gap: 0.5rem;
  margin: auto;
  min-height: 100vh;
  padding: 1rem;
  position: relative;

  & > *:where(header, main):not(:empty) {
    background-color: var(--clr-fg);
    border: 1px solid var(--clr-line);
     border-radius: var(--msr-radius);
     border-bottom: 4px double var(--clr-line);
    padding: 1rem;
    width: 100%;
     max-width: min(90ch, calc(100vw));
     min-width: 300px;
  }

  & > main {
    display: flex;
     flex-direction: column;
     gap: 1rem;
    min-height: 50vh;

    & > .implementation-wrapper:not(.isnt-active) {
      display: flex;
       flex-direction: column;
       gap: 1rem;
    }
  }

  & > footer {
    margin-top: auto;

    &:hover a {
      &::before,
      &::after {
        content: "\\2620";
      }
    }
  }

  & .isnt-active { display: none; }
`;

const SOURCE_URL =
  // eslint-disable-next-line max-len
  'https://github.com/tif-calin/bazaar-fair-emporium-playground-whatever/tree/main/app/pages/cladetable';

const IMPLEMENTATIONS = {
  LocalShroomKey: {
    component: LocalShroomKey,
    title: 'LocalShroomKey',
    description:
      'Input some coordinates below and to generate a key for mushrooms that grow nearby in this time of year. This data is sourced from iNaturalist observations. The characteristics are sourced from Wikipedia.',
  },
  SpeciesRelativesSnapshot: {
    component: SpeciesRelativesSnapshot,
    title: 'SpeciesRelativesSnapshot',
    description:
      'Enter in a species and get back a cladogram giving you a snapshot of closely related species that are "popular" based on their Wikipedia page hits.',
  },
};

const ImplementationSelector = styled.ul`
  display: flex;
   gap: 1rem;
  list-style: none;
  max-width: 100%;
  overflow-x: auto;
  padding: 2px;
  position: relative;

  & > .implementation-option {
    display: flex;
    transition: backdrop-filter 0.15s ease-in-out;
    min-width: max(80%, 350px);

    & p { line-height: 1.45; }

    & > button {
      background: none;
      border: 1px solid var(--clr-line);
       border-radius: var(--msr-radius);
      padding: 0.5rem;

      &:focus-within {
        border-color: #0000;
        outline: 2px dashed var(--clr-focus);
      }
    }

    &.is-active {
      backdrop-filter: invert(0.1);

      &:not(:focus-within) { border-color: var(--clr-focus); }
    }
  }
`;

const CladeTablePage = () => {
  const [selectedKey, setSelectedKey] = useQueryParamState<keyof typeof IMPLEMENTATIONS>(
    'tab',
    'LocalShroomKey'
  );

  return (
    <Page>
      <header>
        <h1>CladeTable</h1>
      </header>
      <main>
        <ToolBar />
        <ImplementationSelector role="tablist">
          {objectEntries(IMPLEMENTATIONS).map(([key, { title, description }]) => (
            <li
              className={`implementation-option ${selectedKey === key ? 'is-active' : ''}`}
              key={key}
              role="presentation"
            >
              <button role="tab" onClick={() => setSelectedKey(key)}>
                <p>
                  <span style={{ fontWeight: '450' }}>{title}</span>
                  <br />
                  {description}
                </p>
              </button>
            </li>
          ))}
        </ImplementationSelector>
        {Object.entries(IMPLEMENTATIONS).map(([key, props]) => (
          <div
            key={key}
            className={`implementation-wrapper ${key === selectedKey ? undefined : 'isnt-active'}`}
          >
            <props.component />
          </div>
        ))}
      </main>
      <footer>
        <a href={SOURCE_URL}> steal this </a>
      </footer>
    </Page>
  );
};

export default memo(CladeTablePage);
