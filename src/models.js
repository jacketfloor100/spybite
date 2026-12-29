// One stage per unique Claude API snapshot, plus the separately announced Gov family.
// Month precision avoids confusing API snapshot dates with public announcement days.
// The original 1.x revisions use version order when release days are unavailable.
const historyRows=[
  ['Claude 1.0',                  'Mar 2023','claude-1.0'],
  ['Claude Instant 1.0',          'Mar 2023','claude-instant-1.0'],
  ['Claude 1.1',                  '2023','claude-1.1'],
  ['Claude 1.2',                  '2023','claude-1.2'],
  ['Claude Instant 1.1',          '2023','claude-instant-1.1'],
  ['Claude 1.3',                  '2023','claude-1.3'],
  ['Claude 2.0',                  'Jul 2023','claude-2.0'],
  ['Claude Instant 1.2',          'Aug 2023','claude-instant-1.2'],
  ['Claude 2.1',                  'Nov 2023','claude-2.1'],
  ['Claude 3 Sonnet',             'Mar 2024','claude-3-sonnet-20240229'],
  ['Claude 3 Opus',               'Mar 2024','claude-3-opus-20240229'],
  ['Claude 3 Haiku',              'Mar 2024','claude-3-haiku-20240307'],
  ['Claude 3.5 Sonnet',           'Jun 2024','claude-3-5-sonnet-20240620'],
  ['Claude 3.5 Sonnet V2',        'Oct 2024','claude-3-5-sonnet-20241022'],
  ['Claude 3.5 Haiku',            'Nov 2024','claude-3-5-haiku-20241022'],
  ['Claude 3.7 Sonnet',           'Feb 2025','claude-3-7-sonnet-20250219'],
  ['Claude Sonnet 4',             'May 2025','claude-sonnet-4-20250514'],
  ['Claude Opus 4',               'May 2025','claude-opus-4-20250514'],
  ['Claude Gov',                  'Jun 2025',null],
  ['Claude Opus 4.1',             'Aug 2025','claude-opus-4-1-20250805'],
  ['Claude Sonnet 4.5',           'Sep 2025','claude-sonnet-4-5-20250929'],
  ['Claude Haiku 4.5',            'Oct 2025','claude-haiku-4-5-20251001'],
  ['Claude Opus 4.5',             'Nov 2025','claude-opus-4-5-20251101'],
  ['Claude Opus 4.6',             'Feb 2026','claude-opus-4-6'],
  ['Claude Sonnet 4.6',           'Feb 2026','claude-sonnet-4-6'],
  ['Claude Mythos Preview',       'Apr 2026','claude-mythos-preview'],
  ['Claude Opus 4.7',             'Apr 2026','claude-opus-4-7'],
  ['Claude Opus 4.8',             'May 2026','claude-opus-4-8'],
  ['Claude Fable 5',              'Jun 2026','claude-fable-5'],
  ['Claude Mythos 5',             'Jun 2026','claude-mythos-5'],
  ['Claude Sonnet 5',             'Jun 2026','claude-sonnet-5'],
  ['Claude Opus 5',               'Jul 2026','claude-opus-5'],
  ['Claude Fable 5.1',            'Sep 2026','claude-fable-5-1'],
  ['Claude Mythos 5.1',           'Sep 2026','claude-mythos-5-1'],
  ['Claude Opus 5.5',             'Sep 2026','claude-opus-5-5'],
  ['Claude Sonnet 5.5',           'Sep 2026','claude-sonnet-5-5'],
  ['Claude Haiku 5.5',            'Oct 2026','claude-haiku-5-5'],
  ['Claude Fable 5.2',            'Nov 2026','claude-fable-5-2'],
  ['Claude Mythos 5.2',           'Nov 2026','claude-mythos-5-2'],
  ['Claude Sonnet 5.6',           'Dec 2026','claude-sonnet-5-6'],
  ['Claude Opus 5.6',             'Dec 2026','claude-opus-5-6']
];
const traits={
  Classic:{tint:'#ff9152',trait:'SWARM',tip:'Shoot close spies first'},
  Instant:{tint:'#62eeff',trait:'AFTERBURN',tip:'Fire before the dash'},
  Haiku:{tint:'#5bfac3',trait:'SIDESTEP',tip:'Hit to pin it in place'},
  Sonnet:{tint:'#8ab9ff',trait:'TWIN RUSH',tip:'Kill one to stun twin'},
  Opus:{tint:'#ffda45',trait:'AEGIS',tip:'Shoot both gold locks'},
  Gov:{tint:'#c1cdf8',trait:'LASER LOCK',tip:'Hit twice to jam laser'},
  Fable:{tint:'#e8a4ff',trait:'MIRAGE',tip:'Follow the real shadow'},
  Mythos:{tint:'#ff657c',trait:'BLOOD LINK',tip:'Shoot the marked spy'},
  Boss:{tint:'#ff566c',trait:'IMMORTAL',tip:'Shoot the scan eyes'}
};
const models=historyRows.map(([name,date,id],i)=>{
  const family=Object.keys(traits).find(k=>name.includes(k))||'Classic';
  return {name,date,id,family,...traits[family],level:i+1};
});
const FINAL=models.length+1;
const bossModel={name:'Model 7',date:'Fiction',family:'Boss',...traits.Boss,level:FINAL};
const roster=[...models,bossModel];
let levelPage=0;
const perPage=7;
const pages=Math.ceil(roster.length/perPage);
