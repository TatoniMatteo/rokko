import { RokkoIcon, rokkoIcons, type RokkoIconName } from './RokkoIcon';
import homeIcon from '../../../docs/design/ux-v2/icons/home.svg?no-inline';
import searchIcon from '../../../docs/design/ux-v2/icons/search.svg?no-inline';
import settingsIcon from '../../../docs/design/ux-v2/icons/settings.svg?no-inline';
import addIcon from '../../../docs/design/ux-v2/icons/add.svg?no-inline';
import closeIcon from '../../../docs/design/ux-v2/icons/close.svg?no-inline';
import moreIcon from '../../../docs/design/ux-v2/icons/more.svg?no-inline';
import globeIcon from '../../../docs/design/ux-v2/icons/globe.svg?no-inline';

const workspaceIcons = { home: homeIcon, search: searchIcon, settings: settingsIcon, plus: addIcon,
  close: closeIcon, more: moreIcon, globe: globeIcon };

// Font Awesome Free 6.7.2 — CC BY 4.0; attribution in assets/icons/FONT-AWESOME-LICENSE.txt.
const icons = {
  "pause": {"viewBox": "0 0 320 512", "path": "M48 64C21.5 64 0 85.5 0 112L0 400c0 26.5 21.5 48 48 48l32 0c26.5 0 48-21.5 48-48l0-288c0-26.5-21.5-48-48-48L48 64zm192 0c-26.5 0-48 21.5-48 48l0 288c0 26.5 21.5 48 48 48l32 0c26.5 0 48-21.5 48-48l0-288c0-26.5-21.5-48-48-48l-32 0z"},
  "sliders": {
    "viewBox": "0 0 24 24",
    "path": "M3 4h18v2H3zm0 7h18v2H3zm0 7h18v2H3zM7 2h2v6H7zm8 7h2v6h-2zm-5 7h2v6h-2z"
  },
};
export function Icon({ name, size = 18 }: { name: keyof typeof icons | keyof typeof workspaceIcons | RokkoIconName; size?: number }) {
 if (name in workspaceIcons) return <span aria-hidden="true" className="workspace-icon"
  style={{ width: size, height: size, maskImage: `url("${workspaceIcons[name as keyof typeof workspaceIcons]}")` }}/>;
 if (name in rokkoIcons) return <RokkoIcon name={name as RokkoIconName} size={size}/>;
 const value = icons[name as keyof typeof icons];
 return <svg aria-hidden="true" width={size} height={size} viewBox={value.viewBox} fill="currentColor"><path d={value.path}/></svg>;
}
