import './game.css';
import { mountGame } from './play.js';

export function mount(root, api) {
  let dev = null;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(location.search);
    const name = params.get('bridge');
    if (name) dev = { name };
  }
  return mountGame(root, { ...api, dev });
}
