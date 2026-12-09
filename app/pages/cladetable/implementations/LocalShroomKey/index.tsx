import React, { useCallback, useId, useMemo, useState } from 'react';
import FromNewickAndCsv from '../../components/CladeTable/components/FromNewickAndCsv';
import Input from '../../components/Input';
import Button from '../../components/Button';
import ActionArea from '../../components/CladeTable/components/ActionArea';
import { styled } from '@linaria/react';
import type { CladeTableData } from '../../components/CladeTable/types';
import {
  generateMycomorphboxViz,
  getNeabyMonthsForINaturalist,
  MORPHOLOGY_CATEGORIES,
} from './utils/data-synthesis';
import { withInMemoryCache } from '~/utils/cache';
import FiltersForm from './DiagnosticFeaturesFiltersForm';
import useDiagnosticFeaturesFilters from './useDiagnosticFeaturesFilters';
import { makePredefinedColumn } from './utils/column-rendering';
import { prettyCoord } from './utils/common';
import ProjectDescription from './ProjectDescription';

const CoordinateActions = styled.form`
  display: flex;
   align-items: center;
   flex-wrap: wrap;
   gap: 1rem;
  margin-top: 1rem;

  & > .input.number {
    min-width: 6rem;
    &:nth-of-type(3) { min-width: 3.5rem; }
  }
`;

const DEFAULT_CITIES = [
  [0.0, 0.0], // Null Island
  [19.4333, -99.1333], // Mexico City
  [35.704, 139.5577], // pigeon people of Japan
  [38.2501, -122.4103], // Windows XP
  [41.9658, -74.9061], // Agloe, NY
  [42.0303, -87.9123], // 100 Gecs Tree
  [42.3787, -71.3452], // Gerald
  [44.73789, -63.30503], // This, That, and The Other
  [53.543, -2.912], // Argleton Village
] as Array<[lat: number, lng: number]>;
const defaultOfTheDay = DEFAULT_CITIES[new Date().getDay() % DEFAULT_CITIES.length];

const iNatWebsiteLink = (lat: number, lng: number, radius = 12) => {
  const params = new URLSearchParams({
    lat: lat.toString(),
    lng: lng.toString(),
    month: getNeabyMonthsForINaturalist().join(','),
    radius: radius.toString(),
    taxon_id: '47170',
    view: 'species',
  });

  return `https://www.inaturalist.org/observations?${params}`;
};

const VIZ_OPTIONS = { onlyRenderPredefinedColumns: true };

const LocalShroomKey = () => {
  const [csv, setCsv] = useState('');
  const [newick, setNewick] = useState('');
  const [tallies, setTallies] =
    useState<Awaited<ReturnType<typeof generateMycomorphboxViz>>['tallies']>();

  const [latitude, setLatitude] = useState(defaultOfTheDay[0]);
  const [longitude, setLongitude] = useState(defaultOfTheDay[1]);
  const [radius, setRadius] = useState(30);

  const handleFindMy = useCallback(() => {
    if (!('geolocation' in navigator)) return console.warn('Geolocation is not supported');

    navigator.geolocation.getCurrentPosition(position => {
      const { latitude, longitude } = position.coords;
      setLatitude(prettyCoord(latitude));
      setLongitude(prettyCoord(longitude));
    });
  }, []);

  const handleSubmit = useCallback(async () => {
    const { csv, newick, tallies } = await withInMemoryCache(
      generateMycomorphboxViz,
      latitude,
      longitude,
      { radius }
    );

    setCsv(csv);
    setNewick(newick);
    setTallies(tallies);
  }, [latitude, longitude, radius]);

  const { toggles, handleToggle } = useDiagnosticFeaturesFilters();

  const predefinedColumns: CladeTableData['columns'] = useMemo(() => {
    return (['name', ...MORPHOLOGY_CATEGORIES] as const).map(key =>
      makePredefinedColumn(key, tallies, toggles)
    );
  }, [tallies, toggles]);

  const vizId = useId();

  return (
    <>
      <CoordinateActions onSubmit={handleSubmit} action={console.log}>
        <Input
          kind="number"
          label="Latitude"
          name="latitude"
          onChange={e => setLatitude(Number(e.target.value) || 0)}
          step="0.001"
          type="number"
          value={latitude}
        />
        <Input
          kind="number"
          label="Longitude"
          name="longitude"
          onChange={e => setLongitude(Number(e.target.value) || 0)}
          step="0.001"
          type="number"
          value={longitude}
        />
        <Button kind="secondary" onClick={handleFindMy} type="button">
          Find My Location
        </Button>
        <Input
          kind="number"
          label="Radius (km)"
          name="longitude"
          onChange={e => setRadius(Number(e.target.value) || 0)}
          type="number"
          value={radius}
        />
        <Button>Submit</Button>
      </CoordinateActions>
      {csv && newick && <FiltersForm csv={csv} handleToggle={handleToggle} toggles={toggles} />}
      <FromNewickAndCsv
        csv={csv}
        newick={newick}
        options={VIZ_OPTIONS}
        predefinedColumns={predefinedColumns}
        vizId={vizId}
      />
      {!!newick && (
        <ActionArea cladeTableId={vizId}>
          {!!newick.length && (
            <a href={iNatWebsiteLink(latitude, longitude)} target="_blank">
              See on iNaturalist &rarr;
            </a>
          )}
        </ActionArea>
      )}
      <ProjectDescription />
    </>
  );
};

export default React.memo(LocalShroomKey);
