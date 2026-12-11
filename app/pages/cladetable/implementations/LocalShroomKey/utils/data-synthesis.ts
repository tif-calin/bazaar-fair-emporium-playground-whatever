import { trimUnnecessaryParents } from '~/pages/cladetable/components/PhylogeneticCladeTable/utils/prepareNewickTree';
import { unparseCsv } from '~/pages/cladetable/utils/csv';
import { parseNewick, unparseNewick } from '~/pages/cladetable/utils/newick';
import { getNearbySpecies } from '~/pages/cladetable/utils/services/inaturalist';
import { getInducedSubtree } from '~/pages/cladetable/utils/services/opentree';
import { tally } from '~/utils/collections';
import { objectFromEntries } from '~/utils/object';

export const MORPHOLOGY_CATEGORIES = [
  'stipeCharacter',
  'whichGills',
  'capShape',
  'hymeniumType',
  'ecologicalType',
  'howEdible',
  'sporePrintColor',
] as const;

export type MorphologyCategory = (typeof MORPHOLOGY_CATEGORIES)[number];
export type MorphologyTag = `${MorphologyCategory}:${string}`;
type MycomorphboxData = {
  __version__: '0.3';
  __lastTaxaListScrape__: number | undefined;
  taxaList: string[];
  taxaToSkip: string[];
  pages: Record<
    string,
    {
      __lastScrape__: number;
      identifiers: Record<string, Record<string, string>>;
      latinName: string;
      morphologyTags: string[];
    }
  >;
};

let DATA: MycomorphboxData | undefined = undefined;

export const getNeabyMonthsForINaturalist = () => {
  const currentMonth = new Date().getMonth() + 12;
  return [currentMonth - 1, currentMonth, currentMonth + 1].map(m => ((m + 12) % 12) + 1);
};

type GenerateMycomorphboxVizOptions = {
  radius: number;
  trimSingleParents: boolean;
};

// TODO: figure out an automated way to handle this (culi)
const ottidsThatCauseErrors = new Set([
  '1044745', // Trichaptum abietinum (purplepore bracket)
  '212213', // Cyathus striatus (fluted bird's nest)
  '459131', // Pseudohydnum gelatinosum (toothed jelly fungus)
  '466871', // Tremellodendropsis tuberosa (ashen coral)
  '620435', // Nidulariaceae (bird's nest fungi)
  '687148', // Trichaptum biforme (violet-toothed polypore)
  '717391', // Plicaturopsis crispa (crimped gill)
]);

/**
 * These are clades of fungi that aren't "mushroom"-forming and would never have a Mycomorphbox.
 */
export const EXCLUDED_ANCESTOR_INATIDS = [
  // --- Strictly microscopic fungal clades ---
  123763, // Mucorales (bread/pin molds)
  125609, // Chytridiomycota (aquatic/soil chytrids)
  151868, // Glomeromycota (microscopic arbuscular mycorrhizal soil fungi)
  152029, // Laboulbeniomycetes (microscopic insect ectoparasites)
  152525, // Taphrinales (Taphrina leaf-curls)
  55525, // Erysiphaceae (powdery mildews)
  791866, // Aspergillaceae (Penicillium/Aspergillus molds)
  793974, // Saccharomycotina (single-celled yeasts)

  // --- Strictly rusts & smuts ---
  69968, // Pucciniales (rusts)
  83713, // Ustilaginales (true smuts)

  // --- Strictly flat/crustose/foliose/strap lichens ---
  1094443, // Umbilicariales (rock tripe lichens)
  152028, // Arthoniomycetes (flat script/crust lichens)
  152035, // Pertusariales (flat wart/crust lichens)
  152529, // Lichinales (tiny dark gelatinous crust/tuft lichens)
  152550, // Candelariales (tiny yellow crust/micro-foliose lichens)
  48326, // Ramalinaceae (Ramalina strap/crust lichens)
  48712, // Peltigerales (foliose dog/lung lichens)
  50253, // Lecanoraceae (flat rim/crust lichens)
  54321, // Parmeliaceae (Evernia, Flavoparmelia, Flavopunctelia, Xanthoparmelia, Usnea)
  54755, // Teloschistales (Xanthoria, Xanthomendoza, Teloschistes, Caloplaca)
  60717, // Physciaceae (Physcia, Phaeophyscia rosette/crust lichens)
];
const RE_EXCLUDED_ANCESTOR_INATIDS = new RegExp(
  `(?:^|/)(?:${EXCLUDED_ANCESTOR_INATIDS.join('|')})(?:/|$)`
);

export const generateMycomorphboxViz = async (
  latitude: number,
  longitude: number,
  options?: Partial<GenerateMycomorphboxVizOptions>
) => {
  // 0. Setup opts
  const opts = {
    /** Console logs the most observed iNat fungi species not included in this. */
    logMissingSpecies: true,
    perPage: 200,
    radius: 20,
    trimSingleParents: true,
    ...options,
  };

  // 1. Load local data
  DATA ||= (await import('../mycomorphbox-data.json')) as MycomorphboxData;

  // 2. Fetch data
  const months = getNeabyMonthsForINaturalist();
  const inatData = await getNearbySpecies({
    latitude,
    longitude,
    months,
    per_page: opts.perPage,
    radius: opts.radius,
    taxon_id: 47170,
  });
  if (!inatData) throw new Error(`No iNaturalist results found: (${latitude}, ${longitude})`);

  // 3. Prepare data
  const speciesNearMe = new Set(inatData.results.map(sp => sp.taxon.name));
  const speciesNearMeById = new Set(inatData.results.map(sp => `${sp.taxon.id}`));

  const csvData = Object.entries(DATA.pages)
    .filter(([k, p]) => {
      let inatMatch = false;

      // sometimes the accepted latin name is different from the page name
      if ([k, p.latinName].some(s => speciesNearMe.has(s))) inatMatch = true;
      if (speciesNearMeById.has(p.identifiers[p.latinName]['iNaturalist'])) inatMatch = true;

      const ottid = p.identifiers[p.latinName]['Open Tree of Life'];
      if (!ottid) {
        if (inatMatch) console.log(`No Open Tree of Life ID for ${p.latinName}`, p);
        return false;
      }
      if (ottidsThatCauseErrors.has(ottid)) return false;

      return inatMatch;
    })
    .map(([k, s]) => {
      const primaryWikidataEntry = s.identifiers[s.latinName];
      const inatid = primaryWikidataEntry['iNaturalist'];
      const inatEntry = inatData.results.find(
        res => `${res.taxon.id}` === inatid || [k, s.latinName].includes(res.taxon.name)
      );

      const row = {
        ottid: primaryWikidataEntry['Open Tree of Life'],
        name: s.latinName,
        ...objectFromEntries(
          MORPHOLOGY_CATEGORIES.map(colKey => [
            colKey,
            s.morphologyTags
              .filter(tag => tag.startsWith(colKey))
              .toSorted()
              .map(tag => tag.split(':')[1])
              .join(', '),
          ])
        ),
        inatid,
        imageUrl: inatEntry?.taxon?.default_photo?.square_url || '',
        commonName: inatEntry?.taxon?.preferred_common_name || '',
      };

      if (!row.imageUrl) console.log(`No image found for ${row.name}`, row);

      return row;
    });

  const csvHeaders = ['ottid', 'name', 'imageUrl', 'commonName', ...MORPHOLOGY_CATEGORIES] as const;
  const csv = unparseCsv([[...csvHeaders], ...csvData.map(s => csvHeaders.map(key => s[key]))]);

  const tallies = objectFromEntries(
    MORPHOLOGY_CATEGORIES.map(key => [key, tally(csvData.map(row => row[key].split(', ')).flat())])
  );

  // TODO(culi): display this info in the UX along with why it failed?
  if (opts.logMissingSpecies) {
    const capturedSpeciesIds = new Set(csvData.map(s => s.inatid));
    const mostObservedExcludedSpecies = inatData.results
      .filter(sp => !capturedSpeciesIds.has(`${sp.taxon.id}`))
      .filter(sp => !RE_EXCLUDED_ANCESTOR_INATIDS.test(sp.taxon.ancestry))
      .map(({ count, taxon }) => ({ count, name: taxon.name, taxon }));
    console.log('Excluded most-observed mushrooms:', mostObservedExcludedSpecies);
    console.log(
      'Most are missing because of taxonomic changes on iNaturalist that Wikidata has not yet ' +
        'caught up with. The other most common reason is that the Wikipedia page does not have a ' +
        'Mycomorphbox yet. If a species is in the clade but are missing pictures , it likely ' +
        'means the iNaturalist ID listed on Wikidata is not up to date but the latin name is the ' +
        'same. This list does not take into account species that are dropped because their OTOL ' +
        'node is fucked.'
      /**
       * Checks:
       * - does it match the same name as the Wikipedia page? What about the Wikidata name?
       * - does it have a Mycomorphbox on the Wikipedia page? Or is it part of a clade that won't
       *   have a Mycomorphbox like molds/lichen/smuts?
       * - do the OTTIDs cause some sort of error?
       * - is the Wikidata-listed iNaturalist ID valid and up to date?
       * - is the Open Tree of Life ID valid and up to date?
       */
    );
  }

  const inducedSubtree = await getInducedSubtree(
    csvData.map(s => s.ottid),
    { label_format: 'id' }
  );
  if (!inducedSubtree) throw new Error(`No subtree found for ${latitude}, ${longitude}`);
  let newick = inducedSubtree.newick
    .replaceAll(/\)(mrcaott\d+)?ott\d+/g, ')')
    .replaceAll(/ott/g, '');

  if (opts.trimSingleParents) {
    const trimmedNewick = parseNewick(newick);
    trimUnnecessaryParents(trimmedNewick);
    newick = unparseNewick(trimmedNewick);
  }

  return { csv, newick, tallies };
};
