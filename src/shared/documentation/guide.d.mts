export interface GuideSection { id: string; title: string; body: string }
export function searchGuide(sections: GuideSection[], query: string): GuideSection[];
