import { rokkoIcons, type RokkoIconName } from '../RokkoIcon';
import { useRef, useState } from 'react';
import { Accordion, Button, Card, Checkbox, Dialog, IconButton, Radio, SelectField, Switch, TextField } from './index';
import { DesignStyles } from './DesignStyles';
import { Icon } from '../Icon';
import { Page } from '../Page';

/** Development-only catalogue; the production entry eliminates this import. */
export default function ComponentCatalog() {
  const [dark, setDark] = useState(false);
  const [seed, setSeed] = useState('#245dc5');
  const [dialog, setDialog] = useState(false);
  const [mixed, setMixed] = useState(true);
  const initialFocus = useRef<HTMLInputElement>(null);
  const [enabled, setEnabled] = useState(true);
  return <DesignStyles seed={seed} dark={dark}><main className="work-area" style={{ height: '100dvh' }}>
    <Page title="Quiet Workspace" description="Rokko · component catalogue (development only)">
      <Card><h2>Theme</h2><div className="page-actions">
        <label htmlFor="component-catalog-dark"><Switch id="component-catalog-dark" checked={dark} onChange={event => setDark(event.target.checked)}/> Dark</label>
        <label>Seed <input type="color" value={seed} onChange={event => setSeed(event.target.value)}/></label>
      </div></Card>
      <Card><h2>Actions</h2><div className="page-actions">
        <Button>Primary</Button><Button variant="secondary">Secondary</Button>
        <Button variant="tertiary">Tertiary</Button><Button variant="danger-button">Destructive</Button>
        <Button disabled>Disabled</Button><Button loading>Loading</Button>
        <IconButton label="Settings"><Icon name="settings"/></IconButton>
      </div></Card>
      <Card><h2>Fields and selection</h2><div className="settings-grid">
        <TextField label="Service name" hint="Persistent label with hint" defaultValue="Research"/>
        <TextField label="Website" defaultValue="http://example.test" error="Enter an HTTPS address"/>
        <label htmlFor="component-catalog-notifications" className="notification-toggle"><Switch id="component-catalog-notifications" checked={enabled} onChange={event => setEnabled(event.target.checked)}/> Enable notifications</label>
        <label className="notification-toggle" htmlFor="component-catalog-checkbox"><Checkbox id="component-catalog-checkbox" indeterminate={mixed} onChange={() => setMixed(false)}/> Select an item</label>
        <fieldset><legend>Destination</legend><label htmlFor="component-catalog-radio-workspace"><Radio id="component-catalog-radio-workspace" name="destination" defaultChecked/> Workspace</label><label htmlFor="component-catalog-radio-global"><Radio id="component-catalog-radio-global" name="destination"/> Always visible</label></fieldset>
        <SelectField id="component-catalog-select" label="Workspace" hint="Native keyboard navigation"><option>Personal</option><option>Work</option></SelectField>
      </div></Card>
      <Card><h2>Rokko icons V2</h2><div className="page-actions">
        {(Object.keys(rokkoIcons) as RokkoIconName[]).map(name => <span key={name}><Icon name={name} size={24}/> {name}</span>)}
      </div></Card>
      <Card><h2>Feedback</h2><div className="page-actions">
        {(['success', 'warning', 'info', 'danger'] as const).map(role => <span key={role} style={{ color: `var(--${role})` }}>{role}</span>)}
      </div></Card>
      <Accordion title="Optional settings" description="Native disclosure, keyboard and focus behavior">
        <TextField label="Details" hint="Secondary options remain grouped here"/>
      </Accordion>
      <Card><h2>Dialog</h2><Button variant="secondary" onClick={() => setDialog(true)}>Open dialog</Button></Card>
      <Dialog title="Example dialog" open={dialog} initialFocusRef={initialFocus} onCancel={() => setDialog(false)}><h2>Example dialog</h2><TextField label="Name" ref={initialFocus}/><Button onClick={() => setDialog(false)}>Close</Button></Dialog>
    </Page>
  </main></DesignStyles>;
}
