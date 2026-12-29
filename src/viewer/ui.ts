import type { View } from '../model/catalog.ts';
import { icons } from './icons.ts';
type Icon = keyof typeof icons;

interface Elements {
  view: HTMLCanvasElement;
  slider: HTMLInputElement;
  latin: HTMLInputElement;
  textures: HTMLInputElement;
  pct: HTMLOutputElement;
  partSearch: HTMLInputElement;
  leaders: SVGSVGElement;
  cameraList: HTMLDivElement;
}
type Control =
  | View
  | 'family'
  | 'chooseOrgan'
  | 'openOrgan'
  | 'organSolo'
  | 'pieces'
  | 'inside'
  | 'openInside'
  | 'colors'
  | 'cutaway'
  | 'layerAll'
  | 'layerA'
  | 'layerB'
  | 'reference'
  | 'levels'
  | 'deep'
  | 'tag'
  | 'labelSettings'
  | 'play'
  | 'reset'
  | 'fit'
  | 'zoomin'
  | 'zoomout'
  | 'save'
  | 'fullscreen'
  | 'about'
  | 'list'
  | 'close'
  | 'return'
  | 'camera'
  | 'solo'
  | 'all'
  | 'region'
  | 'motion'
  | 'hidePart'
  | 'restore'
  | 'backList'
  | 'start'
  | 'end'
  | 'home';
type Block =
  | 'app'
  | 'network'
  | 'organSoloTitle'
  | 'organViews'
  | 'studyNote'
  | 'layerButtons'
  | 'referenceName'
  | 'labels'
  | 'labelTools'
  | 'labelOptions'
  | 'hint'
  | 'hintGroup'
  | 'hintName'
  | 'hintLatin'
  | 'shade'
  | 'dock'
  | 'panel'
  | 'body'
  | 'heading'
  | 'familyName'
  | 'focusBar'
  | 'previews'
  | 'resolution'
  | 'detailTools'
  | 'pieceCount'
  | 'quantity'
  | 'travel'
  | 'tools'
  | 'note'
  | 'loading'
  | 'groups'
  | 'results'
  | 'geometry'
  | 'viewer'
  | 'backLabel'
  | 'cameraName'
  | 'returnLabel'
  | 'cameraWrap'
  | 'header';
type Nodes = Elements & Record<Control, HTMLButtonElement> & Record<Block, HTMLElement>;
export function $<K extends keyof Nodes>(id: K): Nodes[K] {
  const element = document.getElementById(id);
  if (!element) throw Error('Missing element #' + id);
  return element as Nodes[K];
}
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b));
export function icon(name: Icon, size = 21) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" width="${size}" height="${size}" aria-hidden="true">${icons[name]}</svg>`;
}
export function setButton(id: Control, ic: Icon, label: string) {
  const b = $(id);
  b.title = label;
  b.setAttribute('aria-label', label);
  b.innerHTML = icon(ic);
}
