import { styled } from '@linaria/react';

const Wrapper = styled.div`
  border: 1px solid var(--clr-line);
  margin: 1rem 0;
  padding: 0.5rem;

  ul {
    margin-top: 0.5rem;
  }
`;

const ProjectDescription = () => {
  return (
    <Wrapper>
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
          species are missing you can fix/add a Mycomorphbox template to that species' Wikipedia
          page.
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
          is quite off. Unfortunately, OTOL's coverage of fungal phylogenetic studies is not as
          great as it is for other groups. Although it's a bit more complicated, anybody can
          contribute phylogenetic trees from various studies they want included. OTOL only releases
          a new global synthetic tree a few times a year so it may take a while for your
          contribution to be reflected in LocalShroomKey.
        </li>
      </ul>
    </Wrapper>
  );
};

export default ProjectDescription;
