export type ClaimStatus = 'pending' | 'done' | 'missed';
 
export type MissReasonPreset =
  | 'Low energy'
  | 'Ran out of time'
  | 'Not for me'
  | 'Tired !';
 
export interface ClaimItem {
  id: string;
  text: string;
  status: ClaimStatus;
  missReason?: string;
}
 
export interface SideQuest {
  id: string;
  text: string;
  createdAt: number;
}
 
export type VibePresetId =
  | 'classic'
  | 'midnight'
  | 'dreamy'
  | 'sunset'
  | 'mint'
  | 'lily'
  | 'darkPurple'
  | 'monochrome'
  | 'beige'
  | 'rose'
  | 'darkRose'
  | 'sky'
  | 'darkSky';
 
export type EdgeStyle = 'serrated' | 'perforated' | 'clean';
export type FontStyle = 'mono' | 'sans' | 'serif';
export type StampInkMode = 'accent' | 'auto' | 'red' | 'black';
export type PaperWear = 'fresh' | 'faded' | 'aged';
 
export type PresetStamp =
  | 'DID IT !'
  | 'COMPLETED'
  | 'HALF DONE AT LEAST'
  | 'MISSED'
  | 'STRAIGHT UP BS TODAY';
 
export type SuggestedStamp =
  | 'VERIFIED'
  | 'COMPLETE'
  | 'PARTIAL'
  | 'UNFINISHED'
  | 'OFF-PLAN';
 
export interface ThemeConfig {
  mode: 'preset' | 'custom';
  vibe: VibePresetId;
  backdropType: 'solid' | 'gradient';
  backdropSolid: string;
  backdropGradA: string;
  backdropGradB: string;
  backdropAngle: number;
  paper: string;
  ink: string;
  accent: string;
  glassEnabled: boolean;
  glassBlur: number;
  glassOpacity: number;
  edge: EdgeStyle;
  font: FontStyle;
  grain: boolean;
  stampInk?: StampInkMode;
  paperWear?: PaperWear;
  tiltEnabled?: boolean;
}
 
export interface SavedStub {
  id: string;
  dateISO: string;
  displayDate: string;
  serial: string;
  moniker: string;
  claims: ClaimItem[];
  sideQuests: SideQuest[];
  honestyRate: number;
  stamp: string;
  note: string;
  themeSnapshot: ThemeConfig;
  tornAt: number;
}
 
export interface DayDraft {
  dateISO: string;
  locked: boolean;
  claims: ClaimItem[];
  sideQuests: SideQuest[];
  printed: boolean;
  torn: boolean;
  tornStub: SavedStub | null;
  chosenStamp?: string;
  customNote?: string;
  soundMuted: boolean;
}
 
export interface ReminderPrefs {
  enabled: boolean;
  morningTime: string;
  eveningTime: string;
  lastFiredSlot?: string;
}
 
export interface UserProfile {
  onboarded: boolean;
  moniker: string;
}
 
