/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GameMap, PropTemplate, MapId } from './types';

// Let's create gorgeous templates of props with fitting dimensions
export const OFFICE_PROPS: PropTemplate[] = [
  { id: 'desk_chair', name: 'Swivel Chair', emoji: '💺', color: '#1e293b', bgColor: '#475569', width: 32, height: 32, scoreValue: 120, description: 'Comfortable swivel chair. Easy to squeeze into tight corners.' },
  { id: 'desk', name: 'Office Desk', emoji: '🖥️', color: '#78350f', bgColor: '#b45309', width: 62, height: 42, scoreValue: 50, description: 'Computer desk. Large profile but blends in everywhere.' },
  { id: 'plant', name: 'Potted Plant', emoji: '🪴', color: '#065f46', bgColor: '#10b981', width: 28, height: 28, scoreValue: 150, description: 'Green leafy plant. High score but watch out for cats.' },
  { id: 'water_cooler', name: 'Water Cooler', emoji: '🚰', color: '#1e3a8a', bgColor: '#3b82f6', width: 32, height: 44, scoreValue: 200, description: 'Office chatter magnet. Yields lots of points!' },
  { id: 'file_cabinet', name: 'File Cabinet', emoji: '🗄️', color: '#374151', bgColor: '#6b7280', width: 34, height: 34, scoreValue: 80, description: 'Holds folders of spreadsheets. Tall and sturdy.' },
  { id: 'coffee_mug', name: 'Coffee Mug', emoji: '☕', color: '#9d174d', bgColor: '#f43f5e', width: 20, height: 20, scoreValue: 350, description: 'Microscopic! Extremely hard to hit but incredibly fragile.' },
  { id: 'trash_can', name: 'Recycling Bin', emoji: '🗑️', color: '#065f46', bgColor: '#059669', width: 26, height: 26, scoreValue: 180, description: 'Smells of old draft papers. Cylindrical.' },
  { id: 'copier', name: 'Photocopier', emoji: '📠', color: '#1f2937', bgColor: '#4b5563', width: 48, height: 48, scoreValue: 60, description: 'Rarely jam-free. Chunky rectangle.' },
];

export const WAREHOUSE_PROPS: PropTemplate[] = [
  { id: 'barrel_oil', name: 'Oil Drum', emoji: '🛢️', color: '#b91c1c', bgColor: '#ef4444', width: 34, height: 34, scoreValue: 140, description: 'Industrial oil drum. Highly suspicious, but structurally common.' },
  { id: 'wooden_crate', name: 'Wood Crate', emoji: '📦', color: '#78350f', bgColor: '#d97706', width: 44, height: 44, scoreValue: 100, description: 'Stackable shipping crate. Perfect for hiding in aisles.' },
  { id: 'steel_locker', name: 'Steel Locker', emoji: '🗄️', color: '#4b5563', bgColor: '#9ca3af', width: 30, height: 48, scoreValue: 110, description: 'Tall metal storage unit. Hard to miss.' },
  { id: 'cone', name: 'Caution Cone', emoji: '⚠️', color: '#ea580c', bgColor: '#fb923c', width: 24, height: 24, scoreValue: 220, description: 'Slippery when wet. Tall orange pointer.' },
  { id: 'pallet', name: 'Cargo Pallet', emoji: '🪵', color: '#543d2b', bgColor: '#8c6239', width: 48, height: 16, scoreValue: 160, description: 'Flat wooden slatted support. Quirky dimensions.' },
  { id: 'toolbox', name: 'Red Tool Box', emoji: '🧰', color: '#991b1b', bgColor: '#dc2626', width: 28, height: 18, scoreValue: 250, description: 'Wrenches and bolts inside. Compact horizontal box.' },
  { id: 'cardboard_box', name: 'Cardboard Box', emoji: '📦', color: '#a16207', bgColor: '#fbbf24', width: 32, height: 32, scoreValue: 130, description: 'Standard shipping carton. Very ubiquitous.' },
];

export const CAFE_PROPS: PropTemplate[] = [
  { id: 'cafe_table', name: 'Cafe Table', emoji: '🪑', color: '#451a03', bgColor: '#9a3412', width: 50, height: 50, scoreValue: 80, description: 'Round wooden dining table. Great for centers.' },
  { id: 'cafe_stool', name: 'Bar Stool', emoji: '🪞', color: '#1f2937', bgColor: '#d97706', width: 28, height: 28, scoreValue: 150, description: 'High seating stool. Elegant slim footprint.' },
  { id: 'espresso_machine', name: 'Espresso Bar', emoji: '🎛️', color: '#312e81', bgColor: '#6366f1', width: 46, height: 32, scoreValue: 180, description: 'Industrial coffee brewer. Full of pressure mechanisms.' },
  { id: 'cake_stand', name: 'Pastry Stand', emoji: '🧁', color: '#db2777', bgColor: '#f472b6', width: 26, height: 26, scoreValue: 250, description: 'Mouthwatering tier of cupcakes. Tiny and sweet.' },
  { id: 'bookshelf', name: 'Cafe Bookcase', emoji: '📚', color: '#4d1e01', bgColor: '#a16207', width: 54, height: 22, scoreValue: 110, description: 'A cozy collection of indie books. Long and flat.' },
  { id: 'donut_box', name: 'Donut Tray', emoji: '🍩', color: '#db2777', bgColor: '#fbcfe8', width: 28, height: 24, scoreValue: 280, description: 'Fresh chocolate glazed donuts! Medium size.' },
  { id: 'menu_board', name: 'Chalk Menu', emoji: '📋', color: '#1e293b', bgColor: '#475569', width: 32, height: 42, scoreValue: 160, description: 'Handwritten daily specials board. Tall easel shape.' },
  { id: 'bagel', name: 'Toasted Bagel', emoji: '🥯', color: '#ea580c', bgColor: '#fcd34d', width: 18, height: 18, scoreValue: 400, description: 'Extremely tiny roll! A master of camouflage but hits kill you instantly!' },
];

export const MAPS: Record<MapId, GameMap> = {
  office: {
    id: 'office',
    name: 'Metropolitan Tech Office',
    width: 1000,
    height: 750,
    bgColor: '#f1f5f9', // slate-100
    wallColor: '#cbd5e1', // slate-300
    floorPatternColor: '#e2e8f0', // slate-200
    propsTemplates: OFFICE_PROPS,
    description: 'Workstations, plant partitions, and executive suites. Wide open central corridors but tight storage nooks.',
    seekerSpawn: { x: 50, y: 375 },
    spawnPoints: [
      { x: 300, y: 150 }, { x: 300, y: 600 },
      { x: 500, y: 250 }, { x: 500, y: 500 },
      { x: 700, y: 150 }, { x: 700, y: 600 },
      { x: 900, y: 375 },
    ],
    walls: [
      // Outer boundaries are virtual in game loop, but let's add some inner walls
      // Executive suite left top
      { x: 150, y: 0, w: 20, h: 220 },
      { x: 150, y: 220, w: 120, h: 20 },
      // Executive suite left bottom
      { x: 150, y: 530, w: 20, h: 220 },
      { x: 150, y: 510, w: 120, h: 20 },
      // Central meeting room
      { x: 400, y: 300, w: 200, h: 20 },
      { x: 400, y: 430, w: 200, h: 20 },
      { x: 400, y: 320, w: 20, h: 110 },
      // Right storage bay
      { x: 780, y: 200, w: 20, h: 350 },
      { x: 800, y: 370, w: 100, h: 20 },
    ],
  },
  warehouse: {
    id: 'warehouse',
    name: 'Industrial Pallet Warehouse',
    width: 1000,
    height: 750,
    bgColor: '#e3e4e6', // dust gray
    wallColor: '#9aa0a6',
    floorPatternColor: '#d2d5d8',
    propsTemplates: WAREHOUSE_PROPS,
    description: 'Packed narrow corridors of heavy metal shelves, stacking wooden grates, and caution-marked pathways.',
    seekerSpawn: { x: 500, y: 50 },
    spawnPoints: [
      { x: 100, y: 150 }, { x: 100, y: 600 },
      { x: 300, y: 375 },
      { x: 700, y: 375 },
      { x: 900, y: 150 }, { x: 900, y: 600 },
    ],
    walls: [
      // Grid of shelving units (walls)
      { x: 150, y: 100, w: 60, h: 180 },
      { x: 150, y: 470, w: 60, h: 180 },
      // Central divider block
      { x: 380, y: 220, w: 240, h: 80 },
      { x: 380, y: 450, w: 240, h: 80 },
      // Right storage bays
      { x: 780, y: 100, w: 60, h: 180 },
      { x: 780, y: 470, w: 60, h: 180 },
    ],
  },
  cafe: {
    id: 'cafe',
    name: 'The Roasted Bean Cafe',
    width: 1000,
    height: 750,
    bgColor: '#faf7f2', // off-white warm
    wallColor: '#e7e5e4', // stone wall
    floorPatternColor: '#f5f5f4',
    propsTemplates: CAFE_PROPS,
    description: 'An adorable corner cafe with pastry displays, cozy breakfast tables, reading bookshelves, and coffee bars.',
    seekerSpawn: { x: 900, y: 680 },
    spawnPoints: [
      { x: 150, y: 150 }, { x: 150, y: 450 },
      { x: 450, y: 150 }, { x: 450, y: 600 },
      { x: 750, y: 150 }, { x: 750, y: 450 },
    ],
    walls: [
      // Coffee Bar counter in the center-left
      { x: 0, y: 300, w: 320, h: 60 },
      { x: 260, y: 360, w: 60, h: 120 },
      // Cozy semi-enclosed seating corner
      { x: 600, y: 100, w: 200, h: 20 },
      { x: 600, y: 120, w: 20, h: 120 },
      // Kitchen / staff area
      { x: 720, y: 480, w: 280, h: 20 },
      { x: 720, y: 500, w: 20, h: 100 },
    ],
  },
};
