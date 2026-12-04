import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Checkbox, Dialog, IconButton, Radio, SelectField, Switch, TextField } from '../../../src/renderer/components/ui';
import '../../../src/renderer/styles/controls.css';

// Standalone QA entry. No application pages, data, services or IPC are involved.
function ComponentFixture() {
  const [submissions, setSubmissions] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mixed, setMixed] = useState(true);
  const [checked, setChecked] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [dismissible, setDismissible] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  return <main id="component-fixture" style={{ padding: 24 }}>
    <h1>Reusable controls</h1>
    <p id="external-help">Existing description</p>
    <TextField id="name" label="Name" hint="Use a clear name" error="Name is required"
      aria-describedby="external-help external-help" defaultValue="Research"/>
    <SelectField id="destination" name="destination" label="Destination" hint="Choose one"
      defaultValue="work" required><option value="personal">Personal</option><option value="work">Work</option></SelectField>
    <label htmlFor="mixed"><Checkbox id="mixed" indeterminate={mixed} checked={checked}
      onChange={event => { setMixed(false); setChecked(event.target.checked); }}/> Select items</label>
    <label htmlFor="fixed-mixed"><Checkbox id="fixed-mixed" indeterminate checked={false} onChange={() => {}}/> Controlled selection</label>
    <label htmlFor="radio-one"><Radio id="radio-one" name="choice" defaultChecked/> First choice</label>
    <label htmlFor="radio-two"><Radio id="radio-two" name="choice"/> Second choice</label>
    <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
      <Button id="submit" loading={loading} onClick={() => { setSubmissions(value => value + 1); setLoading(true); }}>Save changes</Button>
      <IconButton label="Loading action" loading><span aria-hidden="true">+</span></IconButton>
      <Button id="open-dialog" variant="secondary" onClick={() => setOpen(true)}>Open dialog</Button>
    </div>
    <Button id="open-mounted" onClick={() => setMounted(true)}>Open mounted dialog</Button>
    {mounted && <Dialog title="Mounted dialog" onCancel={() => setMounted(false)}><Button onClick={() => setMounted(false)}>Close mounted dialog</Button></Dialog>}
    <output id="dialog-state">{open ? 'open' : 'closed'}</output>
    <output id="submissions">{submissions}</output>
    <Dialog title="Reusable dialog" open={open} dismissible={dismissible} initialFocusRef={input}
      onCancel={() => setOpen(false)}>
      <h2>Reusable dialog</h2><TextField label="Dialog name" ref={input} id="dialog-name"/>
      <label htmlFor="dismissible"><Switch id="dismissible" checked={dismissible}
        onChange={event => setDismissible(event.target.checked)}/> Allow Escape</label>
      <form method="dialog"><Button type="submit">Done</Button></form>
      <Button id="close-dialog" onClick={() => setOpen(false)}>Close dialog</Button>
    </Dialog>
  </main>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><ComponentFixture/></StrictMode>);
