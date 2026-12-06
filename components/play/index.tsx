'use client';

import { ConceptPlay } from './ConceptPlay';
import { FavoritesPlay, RelationsPlay } from './DataPlay';
import { GeoPlay } from './GeoPlay';
import { RacePlay } from './RacePlay';
import { SqlLab } from './SqlLab';
import { CartPathPlay, IdentityPlay, MethodsPlay, SearchPlay, StatusPlay } from './StorePlay';
import { VersionPlay } from './VersionPlay';

export function Playground({ n }: { n: number }) {
  switch (n) {
    case 1:
      return <ConceptPlay n={1} />;
    case 2:
      return <ConceptPlay n={2} />;
    case 3:
      return <GeoPlay mode="list" />;
    case 4:
      return <GeoPlay mode="cities" />;
    case 5:
      return <GeoPlay mode="filter" />;
    case 6:
      return <GeoPlay mode="page" />;
    case 7:
      return <CartPathPlay />;
    case 8:
      return <MethodsPlay />;
    case 9:
      return <StatusPlay />;
    case 10:
      return <IdentityPlay />;
    case 11:
      return <SearchPlay />;
    case 12:
      return <RacePlay />;
    case 13:
      return <VersionPlay />;
    case 14:
      return <RelationsPlay />;
    case 15:
      return <FavoritesPlay mode="upsert" />;
    case 16:
      return <FavoritesPlay mode="soft" />;
    case 17:
      return <SqlLab />;
    default:
      return null;
  }
}
