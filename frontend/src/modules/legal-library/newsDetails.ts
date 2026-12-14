import type { Regulation } from './regulations';

// Only this draft has a verified news ID and detail snapshot. Other rows use local regulation IDs.
export const draftId = '1469751559897088';

export function newsId(row: Regulation) {
  return row.id === 'snapshot-159' ? draftId : row.id;
}

export const draftDetail = {
  product: '整车',
  filePublished: '2026-10-30',
  certified: '/',
  newlyCertified: '/',
  attachment: '9c6711b2555b404bb1cd26c2c8af9082.pdf',
  source: 'https://regs.cvregs.com/client/newsDraftDetail?id=' + draftId,
};

// Local example transcribed from the supplied screenshot.
export const recorderNews: Regulation = {
  id: 'ru-tachograph-2026',
  title: '俄罗斯运输车辆数字式行车记录仪安装要求',
  jurisdiction: '俄罗斯',
  region: '欧洲',
  number: '',
  originalTitle: '',
  modules: '一般安全',
  vehicles: 'M1、M2、M3、N2、N3',
  published: '2026-11-13',
  effective: '2027-03-01',
  status: '即将生效',
  versions: ['2026'],
};

export const recorderDetail = {
  product: '整车',
  filePublished: recorderNews.published,
  certified: recorderNews.effective,
  newlyCertified: recorderNews.effective,
  attachment: 'a4ff6b2c7b9747149f078f7fc60e79e4.pdf',
  source: '',
};

export interface NewsSection {
  label: string;
  paragraphs: string[];
  points?: string[];
}

export const recorderSections: NewsSection[] = [
  {
    label: '制定背景',
    paragraphs: ['本法规出台的直接目的是为了规范运输车辆安装使用数字式行车记录仪（тахограф，即数字测速计/行驶记录仪）的程序，确保车辆运行数据的真实性与可追溯性，防止篡改，并强化对重型货车和客车驾驶行为的监管。'],
  },
  {
    label: '立法目的',
    paragraphs: ['立法层面的深层意图包括提升道路交通安全水平，通过强制安装具备加密功能的行车记录仪来监控驾驶员的工作时间、行驶速度和里程，预防疲劳驾驶；推动道路运输行业的规范化管理；落实俄罗斯联邦法律关于交通安全的技术监管要求；并实现与欧亚经济联盟技术法规的一致性，促进区域标准化。'],
  },
  {
    label: '内容概要',
    paragraphs: [
      '该法规由俄罗斯运输部于2026年发布，规定了运输车辆安装数字式行车记录仪的具体流程和技术要求。',
      '适用对象为总质量超过3500kg的货运车辆及所有客车的所有者（包括企业、个体经营者和个人）。',
      '主要内容包括：',
    ],
    points: [
      '必须由注册的专业车间在车辆上安装经认证的带加密模块（СКЗИ）的行车记录仪；',
      '完成设备投入使用、参数配置（如车轮周长、车辆识别号等）、铅封固定等步骤，铅封上的印记必须与工坊在名录中的编号一致；',
      '已装备的车辆，车主需确保至少每三年由合规工坊进行一次参数校准或重新配置；在特定变更时也需重新校准；',
      '所有操作需符合GOST 34005-2022标准及相关技术服务规则。',
    ],
  },
  {
    label: '影响分析',
    paragraphs: [
      '该法规将对汽车制造商和改装厂产生直接影响，要求其在新车出厂或车辆运营前集成合规的带加密功能的行车记录系统。',
      '零部件供应商需提供符合GOST标准且列入注册清单的设备。',
      '对于已投入使用的车型，车主必须在2027年3月1日前完成加装改造，否则无法合法运营。',
      '新认证车辆则从2027年3月1日起必须预装符合要求的设备才能通过审批。这会增加初期成本，但也将刺激本地安装服务市场的发展，并推动数字化监管生态建设。',
    ],
  },
];
