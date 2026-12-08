import { useRef, useState } from 'react';
import { styled } from '@linaria/react';

const Wrapper = styled.div`
  border: 1px solid var(--clr-line);
  box-sizing: border-box;
  interpolate-size: allow-keywords;
  margin-top: 1rem;
  overflow: hidden;
  padding: 0.5rem;
  position: relative;
  transition: height 0.15s ease;

  ul {  margin-top: 0.5rem; }

  &[data-expanded='true'] { height: auto; }
  &[data-expanded='false'] { height: 4lh; }
  &[data-expanded='false']::after {
    content: '';
    -webkit-backdrop-filter: blur(3px);
    backdrop-filter: blur(3px);
    height: 2lh;
    inset: auto 0 0;
    -webkit-mask-image: linear-gradient(to bottom, transparent, black 75%);
    mask-image: linear-gradient(to bottom, transparent, black 75%);
    pointer-events: none;
    position: absolute;
  }

  &:focus:not(:focus-visible) {  outline: none; }

  @media (prefers-reduced-motion: reduce) { transition: none; }
`;

const ExpandButton = styled.button`
  background: transparent;
  border: 0;
  cursor: pointer;
  height: 100%;
  inset: 0;
  padding: 0;
  position: absolute;
  width: 100%;
  z-index: 1;

  &:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: -2px;
  }
`;

const ProjectDescription = () => {
  const [expanded, setExpanded] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const handleExpand = () => {
    setExpanded(true);
    wrapperRef.current?.focus({ preventScroll: true });
  };

  return (
    <Wrapper ref={wrapperRef} tabIndex={-1} data-expanded={expanded}>
      <p>
        Thanks for using LocalShroomKey! This project purposely depends on several crowd-sourced
        projects. That means that mistakes are common and that most things can be improved by making
        contributions to those platforms. If the map around you looks a bit odd, consider getting
        involved!
      </p>
      <ul>
        <li>
          We use <strong>iNaturalist</strong> to find all the species that have been identified
          within a certain range of you. You can contribut to that by uploading observations!
        </li>
        <li>
          The trait information comes from a scrape of all the Mycomorphbox templates on{' '}
          <strong>Wikipedia</strong> pages for certain species. If some traits are wrong or some
          species are missing you can fix/add a Mycomorphbox template to that species&apos;
          Wikipedia page.
        </li>
        <li>
          We also use that scrape to get the corresponding <strong>Wikidata</strong> entry which
          allows us to map that ID to Open Tree of Life, iNaturalist IDs, and many others. Sometimes
          Wikidata is behind the latest taxonomic changes on iNaturalist or are missing the Open
          Tree of Life ID. Both of those are easy contributions to make.
        </li>
        <li>
          Lastly but certainly not least, we use the <strong>Open Tree of Life</strong> to get the
          phylogenetic relationships between species. Once we have a list of Open Tree of Life IDs,
          we call the `induced_subtree` API endpoint. You may notice some of the species placement
          is quite off. Unfortunately, OTOL&apos;s coverage of fungal phylogenetic studies is not as
          great as it is for other groups. Although it&apos;s a bit more complicated, anybody can
          contribute phylogenetic trees from various studies they want included. OTOL only releases
          a new global synthetic tree a few times a year so it may take a while for your
          contribution to be reflected in LocalShroomKey.
        </li>
      </ul>

      {!expanded && (
        <ExpandButton
          type="button"
          aria-expanded={false}
          aria-label="Show full project description"
          onClick={handleExpand}
        />
      )}
    </Wrapper>
  );
};

export default ProjectDescription;
