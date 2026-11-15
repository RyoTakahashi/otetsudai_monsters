// SDGs 17の目標（保護者向け表示用）。色は国連の公式カラー。
export interface SdgDef {
  id: number;
  name: string;
  color: string;
}

export const SDGS: SdgDef[] = [
  { id: 1, name: '貧困をなくそう', color: '#E5243B' },
  { id: 2, name: '飢餓をゼロに', color: '#DDA63A' },
  { id: 3, name: 'すべての人に健康と福祉を', color: '#4C9F38' },
  { id: 4, name: '質の高い教育をみんなに', color: '#C5192D' },
  { id: 5, name: 'ジェンダー平等を実現しよう', color: '#FF3A21' },
  { id: 6, name: '安全な水とトイレを世界中に', color: '#26BDE2' },
  { id: 7, name: 'エネルギーをみんなに そしてクリーンに', color: '#FCC30B' },
  { id: 8, name: '働きがいも経済成長も', color: '#A21942' },
  { id: 9, name: '産業と技術革新の基盤をつくろう', color: '#FD6925' },
  { id: 10, name: '人や国の不平等をなくそう', color: '#DD1367' },
  { id: 11, name: '住み続けられるまちづくりを', color: '#FD9D24' },
  { id: 12, name: 'つくる責任 つかう責任', color: '#BF8B2E' },
  { id: 13, name: '気候変動に具体的な対策を', color: '#3F7E44' },
  { id: 14, name: '海の豊かさを守ろう', color: '#0A97D9' },
  { id: 15, name: '陸の豊かさも守ろう', color: '#56C02B' },
  { id: 16, name: '平和と公正をすべての人に', color: '#00689D' },
  { id: 17, name: 'パートナーシップで目標を達成しよう', color: '#19486A' },
];

export function getSdg(id: number): SdgDef | undefined {
  return SDGS.find((s) => s.id === id);
}
