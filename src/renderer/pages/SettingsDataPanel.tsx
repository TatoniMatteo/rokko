import { useEffect, useState } from 'react';
import type { AppSnapshot } from '../../shared/contracts/model';
import { ConfigurationPage } from './ConfigurationPage';
import { RamboxImportPage } from './RamboxImportPage';

export function SettingsDataPanel({ snapshot, onImported, onDirty }: {
  snapshot:AppSnapshot; onImported:(value:AppSnapshot)=>void; onDirty:(value:boolean)=>void;
}) {
  const [configurationDirty,setConfigurationDirty]=useState(false);
  const [ramboxDirty,setRamboxDirty]=useState(false);
  useEffect(()=>onDirty(configurationDirty||ramboxDirty),[configurationDirty,ramboxDirty,onDirty]);
  return <><ConfigurationPage onImported={onImported} onDirty={setConfigurationDirty}/>
    <RamboxImportPage data={snapshot.data} onImported={onImported} onDirty={setRamboxDirty}/></>;
}
